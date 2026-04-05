import argparse
import asyncio
import math
import statistics
import time

import httpx


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description='Run synthetic load scenarios against the backend.')
    parser.add_argument('--base-url', default='http://127.0.0.1:8080')
    parser.add_argument('--scenario', choices=['catalog', 'login', 'mixed'], default='mixed')
    parser.add_argument('--concurrency', type=int, default=50)
    parser.add_argument('--total', type=int, default=500)
    parser.add_argument('--timeout', type=float, default=30.0)
    parser.add_argument('--username')
    parser.add_argument('--password')
    return parser.parse_args()


def percentile(values: list[float], ratio: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    index = min(len(ordered) - 1, max(0, math.ceil(len(ordered) * ratio) - 1))
    return ordered[index]


async def login_for_token(client: httpx.AsyncClient, username: str, password: str) -> str:
    response = await client.post('/auth/login', data={'username': username, 'password': password})
    response.raise_for_status()
    return response.json()['access_token']


async def run_request(client: httpx.AsyncClient, method: str, path: str, **kwargs) -> tuple[bool, float]:
    started = time.perf_counter()
    try:
        response = await client.request(method, path, **kwargs)
        elapsed_ms = (time.perf_counter() - started) * 1000
        return response.status_code < 400, elapsed_ms
    except Exception:  # noqa: BLE001
        elapsed_ms = (time.perf_counter() - started) * 1000
        return False, elapsed_ms


async def main() -> int:
    args = parse_args()

    async with httpx.AsyncClient(base_url=args.base_url, timeout=args.timeout) as client:
        token = None
        if args.username and args.password and args.scenario in {'catalog', 'mixed'}:
            token = await login_for_token(client, args.username, args.password)

        async def worker(queue: asyncio.Queue[int], results: list[tuple[bool, float]]) -> None:
            headers = {}
            if token:
                headers['Authorization'] = f'Bearer {token}'

            while True:
                try:
                    queue.get_nowait()
                except asyncio.QueueEmpty:
                    return

                if args.scenario == 'catalog':
                    outcome = await run_request(
                        client,
                        'GET',
                        '/catalog/universities?page=1&per_page=10',
                        headers=headers,
                    )
                elif args.scenario == 'login':
                    outcome = await run_request(
                        client,
                        'POST',
                        '/auth/login',
                        data={'username': args.username, 'password': args.password},
                    )
                else:
                    batch_started = time.perf_counter()
                    sequence = [
                        ('GET', '/health', {}),
                        ('GET', '/catalog/universities?page=1&per_page=10', {'headers': headers}),
                        ('GET', '/analytics/filters', {'headers': headers}),
                        ('GET', '/favorites/my', {'headers': headers}),
                    ]
                    success = True
                    for method, path, kwargs in sequence:
                        ok, _ = await run_request(client, method, path, **kwargs)
                        success = success and ok
                    outcome = (success, (time.perf_counter() - batch_started) * 1000)

                results.append(outcome)
                queue.task_done()

        queue: asyncio.Queue[int] = asyncio.Queue()
        for index in range(args.total):
            queue.put_nowait(index)

        results: list[tuple[bool, float]] = []
        started = time.perf_counter()
        await asyncio.gather(*[worker(queue, results) for _ in range(args.concurrency)])
        duration = time.perf_counter() - started

    latencies = [latency for _, latency in results]
    success_count = sum(1 for ok, _ in results if ok)
    failure_count = len(results) - success_count

    print(f'scenario={args.scenario}')
    print(f'concurrency={args.concurrency}')
    print(f'total={len(results)}')
    print(f'success={success_count}')
    print(f'failures={failure_count}')
    print(f'error_rate={(failure_count / len(results) * 100) if results else 0:.2f}%')
    print(f'rps={(len(results) / duration) if duration else 0:.2f}')
    print(f'avg_ms={statistics.fmean(latencies) if latencies else 0:.2f}')
    print(f'p95_ms={percentile(latencies, 0.95):.2f}')
    print(f'max_ms={max(latencies) if latencies else 0:.2f}')

    return 0 if failure_count == 0 else 1


if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
