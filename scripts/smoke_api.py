import argparse
import asyncio
import sys
import time

import httpx


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description='Smoke-check core backend endpoints.')
    parser.add_argument('--base-url', default='http://127.0.0.1:8080')
    parser.add_argument('--username')
    parser.add_argument('--password')
    parser.add_argument('--timeout', type=float, default=30.0)
    return parser.parse_args()


async def request(client: httpx.AsyncClient, method: str, path: str, **kwargs) -> tuple[int, float]:
    started = time.perf_counter()
    response = await client.request(method, path, **kwargs)
    elapsed_ms = (time.perf_counter() - started) * 1000
    return response.status_code, elapsed_ms


async def main() -> int:
    args = parse_args()
    failures: list[str] = []
    checks: list[tuple[str, str, dict]] = [
        ('GET', '/health', {}),
        ('GET', '/analytics/filters', {}),
        ('GET', '/graduate-analytics/filters', {}),
        ('GET', '/graduate-analytics/specialties?page=1&per_page=5', {}),
    ]

    async with httpx.AsyncClient(base_url=args.base_url, timeout=args.timeout) as client:
        for method, path, kwargs in checks:
            try:
                status_code, elapsed_ms = await request(client, method, path, **kwargs)
                print(f'{method} {path} status={status_code} ms={elapsed_ms:.2f}')
                if status_code >= 400:
                    failures.append(f'{method} {path} -> {status_code}')
            except Exception as exc:  # noqa: BLE001
                print(f'{method} {path} error={exc}')
                failures.append(f'{method} {path} -> {exc}')

        if args.username and args.password:
            login_started = time.perf_counter()
            login_response = await client.post(
                '/auth/login',
                data={'username': args.username, 'password': args.password},
            )
            login_ms = (time.perf_counter() - login_started) * 1000
            print(f'POST /auth/login status={login_response.status_code} ms={login_ms:.2f}')
            if login_response.status_code >= 400:
                failures.append(f'POST /auth/login -> {login_response.status_code}')
            else:
                token = login_response.json()['access_token']
                client.headers['Authorization'] = f'Bearer {token}'
                for method, path in [
                    ('GET', '/auth/me'),
                    ('GET', '/favorites/my'),
                    ('GET', '/skills/talent-tree'),
                ]:
                    try:
                        status_code, elapsed_ms = await request(client, method, path)
                        print(f'{method} {path} status={status_code} ms={elapsed_ms:.2f}')
                        if status_code >= 400:
                            failures.append(f'{method} {path} -> {status_code}')
                    except Exception as exc:  # noqa: BLE001
                        print(f'{method} {path} error={exc}')
                        failures.append(f'{method} {path} -> {exc}')

    if failures:
        print('Smoke-check failed:')
        for item in failures:
            print(f'  - {item}')
        return 1

    print('Smoke-check passed.')
    return 0


if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
