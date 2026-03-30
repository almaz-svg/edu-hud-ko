const styles = `
  .evebot-stage {
    position: relative;
    width: min(100%, 260px);
    aspect-ratio: 4 / 5;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    isolation: isolate;
  }

  .evebot-aurora {
    position: absolute;
    inset: 6% 10% 18%;
    border-radius: 999px;
    background:
      radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.32), transparent 45%),
      radial-gradient(circle at 24% 70%, rgba(14, 165, 233, 0.16), transparent 34%),
      radial-gradient(circle at 76% 22%, rgba(255, 255, 255, 0.92), transparent 42%);
    filter: blur(6px);
    z-index: 0;
  }

  .evebot-ripple {
    position: absolute;
    inset: 14% 18% 20%;
    border-radius: 999px;
    border: 1px solid rgba(56, 189, 248, 0.22);
    opacity: 0;
    transform: scale(0.72);
    z-index: 0;
  }

  .evebot-shell {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    filter: drop-shadow(0 24px 32px rgba(15, 23, 42, 0.14));
  }

  .evebot-head {
    position: relative;
    width: 150px;
    height: 104px;
    border-radius: 32px;
    background:
      radial-gradient(circle at 26% 18%, rgba(255, 255, 255, 0.98), rgba(255, 255, 255, 0.88) 50%, rgba(226, 232, 240, 0.92) 100%);
    box-shadow:
      inset -10px -12px 18px rgba(203, 213, 225, 0.42),
      inset 10px 12px 18px rgba(255, 255, 255, 0.85);
    transform: rotate(-4deg);
  }

  .evebot-head::after {
    content: '';
    position: absolute;
    inset: auto 28px -16px 28px;
    height: 28px;
    border-radius: 18px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(226, 232, 240, 0.96));
    filter: blur(0.3px);
    z-index: -1;
  }

  .evebot-face {
    position: absolute;
    inset: 14px 18px 20px;
    border-radius: 26px;
    background:
      radial-gradient(circle at 50% 0%, rgba(59, 130, 246, 0.12), transparent 28%),
      radial-gradient(circle at 50% 100%, rgba(15, 23, 42, 0.88), rgba(3, 7, 18, 0.98));
    overflow: hidden;
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.06),
      inset 0 -6px 18px rgba(2, 6, 23, 0.4);
  }

  .evebot-face::before,
  .evebot-face::after {
    content: '';
    position: absolute;
    width: 34px;
    height: 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    filter: blur(2px);
  }

  .evebot-face::before {
    top: 18px;
    left: 20px;
    transform: rotate(-18deg);
  }

  .evebot-face::after {
    bottom: 18px;
    right: 18px;
    transform: rotate(18deg);
  }

  .evebot-eye-row {
    position: absolute;
    inset: 36px 18px auto;
    display: flex;
    justify-content: space-between;
    padding: 0 10px;
  }

  .evebot-eye {
    width: 34px;
    height: 13px;
    border-radius: 999px;
    background: linear-gradient(90deg, rgba(56, 189, 248, 0.95), rgba(125, 211, 252, 1));
    box-shadow:
      0 0 10px rgba(56, 189, 248, 0.46),
      0 0 22px rgba(56, 189, 248, 0.28);
    transform-origin: center;
  }

  .evebot-mouth {
    position: absolute;
    left: 50%;
    bottom: 18px;
    display: flex;
    gap: 4px;
    align-items: flex-end;
    transform: translateX(-50%);
    opacity: 0;
  }

  .evebot-mouth-bar {
    width: 4px;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(125, 211, 252, 0.95), rgba(14, 165, 233, 0.5));
    height: 8px;
  }

  .evebot-body {
    position: relative;
    margin-top: -2px;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    gap: 8px;
  }

  .evebot-arm {
    width: 28px;
    height: 112px;
    border-radius: 18px;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(240, 249, 255, 0.98)),
      linear-gradient(180deg, rgba(226, 232, 240, 0.42), rgba(255, 255, 255, 0.85));
    box-shadow:
      inset -6px -10px 12px rgba(203, 213, 225, 0.34),
      inset 6px 10px 12px rgba(255, 255, 255, 0.68);
    transform-origin: top center;
  }

  .evebot-arm--left {
    transform: rotate(8deg) translateY(6px);
  }

  .evebot-arm--right {
    transform: rotate(-8deg) translateY(6px);
  }

  .evebot-torso {
    position: relative;
    width: 72px;
    height: 134px;
    border-radius: 28px;
    background:
      radial-gradient(circle at 50% 38%, rgba(125, 211, 252, 0.68), rgba(224, 242, 254, 0.86) 34%, rgba(255, 255, 255, 0.96) 74%),
      linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(241, 245, 249, 0.98));
    box-shadow:
      inset 0 -14px 18px rgba(203, 213, 225, 0.4),
      inset 0 12px 18px rgba(255, 255, 255, 0.74);
  }

  .evebot-torso::before {
    content: '';
    position: absolute;
    inset: 22px 22px 34px;
    border-radius: 999px;
    background: radial-gradient(circle, rgba(56, 189, 248, 0.24), rgba(255, 255, 255, 0));
  }

  .evebot-torso::after {
    content: '';
    position: absolute;
    left: 16px;
    bottom: 14px;
    width: 12px;
    height: 12px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.16);
    box-shadow: 0 0 10px rgba(56, 189, 248, 0.22);
  }

  .evebot-orbit {
    position: absolute;
    inset: 8% 16% 16%;
    z-index: 1;
    pointer-events: none;
    opacity: 0;
  }

  .evebot-orbit-dot {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 10px;
    height: 10px;
    margin-left: -5px;
    margin-top: -5px;
    border-radius: 999px;
    background: rgba(56, 189, 248, 0.8);
    box-shadow: 0 0 14px rgba(56, 189, 248, 0.3);
  }

  @keyframes evebot-float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-9px); }
  }

  @keyframes evebot-blink {
    0%, 42%, 100% { transform: scaleY(1); opacity: 1; }
    45%, 47% { transform: scaleY(0.18); opacity: 0.88; }
    62%, 64% { transform: scaleY(0.22); opacity: 0.9; }
  }

  @keyframes evebot-radar {
    0% { opacity: 0; transform: scale(0.74); }
    30% { opacity: 0.56; }
    100% { opacity: 0; transform: scale(1.16); }
  }

  @keyframes evebot-listen-bob {
    0%, 100% { transform: translateY(0px) rotate(-1deg); }
    35% { transform: translateY(-8px) rotate(1.5deg); }
    70% { transform: translateY(-3px) rotate(-1deg); }
  }

  @keyframes evebot-listen-eye {
    0%, 100% { transform: scaleX(1) scaleY(1); }
    50% { transform: scaleX(1.12) scaleY(1.26); }
  }

  @keyframes evebot-think-tilt {
    0%, 100% { transform: translateY(0px) rotate(-2deg); }
    25% { transform: translateY(-6px) rotate(1deg); }
    60% { transform: translateY(-2px) rotate(-3deg); }
  }

  @keyframes evebot-orbit {
    from { transform: rotate(0deg) translateY(-80px) rotate(0deg); }
    to { transform: rotate(360deg) translateY(-80px) rotate(-360deg); }
  }

  @keyframes evebot-thinking-eye {
    0%, 100% { filter: brightness(1); }
    50% { filter: brightness(1.3); }
  }

  @keyframes evebot-speaking-bob {
    0%, 100% { transform: translateY(0px); }
    45% { transform: translateY(-8px); }
    70% { transform: translateY(-4px); }
  }

  @keyframes evebot-speak-eye {
    0%, 100% { transform: scaleX(1); }
    50% { transform: scaleX(0.82) scaleY(1.18); }
  }

  @keyframes evebot-eq {
    0%, 100% { height: 7px; opacity: 0.68; }
    40% { height: 19px; opacity: 1; }
    70% { height: 12px; opacity: 0.84; }
  }

  .evebot--idle .evebot-shell {
    animation: evebot-float 5.6s ease-in-out infinite;
  }

  .evebot--idle .evebot-eye {
    animation: evebot-blink 5.4s ease-in-out infinite;
  }

  .evebot--listening .evebot-shell {
    animation: evebot-listen-bob 1.9s ease-in-out infinite;
  }

  .evebot--listening .evebot-eye {
    animation: evebot-listen-eye 1.15s ease-in-out infinite;
  }

  .evebot--listening .evebot-ripple {
    animation: evebot-radar 2.3s ease-out infinite;
  }

  .evebot--listening .evebot-ripple--2 {
    animation-delay: 0.7s;
  }

  .evebot--thinking .evebot-shell {
    animation: evebot-think-tilt 3.3s ease-in-out infinite;
  }

  .evebot--thinking .evebot-orbit {
    opacity: 1;
  }

  .evebot--thinking .evebot-eye {
    animation: evebot-thinking-eye 1.6s ease-in-out infinite;
  }

  .evebot--thinking .evebot-orbit-dot {
    animation: evebot-orbit 2.8s linear infinite;
  }

  .evebot--thinking .evebot-orbit-dot--2 {
    animation-delay: -0.95s;
  }

  .evebot--thinking .evebot-orbit-dot--3 {
    animation-delay: -1.9s;
  }

  .evebot--speaking .evebot-shell {
    animation: evebot-speaking-bob 1.4s ease-in-out infinite;
  }

  .evebot--speaking .evebot-eye {
    animation: evebot-speak-eye 0.82s ease-in-out infinite;
  }

  .evebot--speaking .evebot-mouth {
    opacity: 1;
  }

  .evebot--speaking .evebot-mouth-bar {
    animation: evebot-eq 0.95s ease-in-out infinite;
  }

  .evebot--speaking .evebot-mouth-bar:nth-child(2) {
    animation-delay: 0.16s;
  }

  .evebot--speaking .evebot-mouth-bar:nth-child(3) {
    animation-delay: 0.32s;
  }
`;

const EveBot = ({ state = 'idle', label = 'Advisor bot' }) => (
  <div className={`evebot-stage evebot--${state}`} role="img" aria-label={label}>
    <style>{styles}</style>
    <div className="evebot-aurora" />
    <div className="evebot-ripple evebot-ripple--1" />
    <div className="evebot-ripple evebot-ripple--2" />
    <div className="evebot-orbit">
      <span className="evebot-orbit-dot evebot-orbit-dot--1" />
      <span className="evebot-orbit-dot evebot-orbit-dot--2" />
      <span className="evebot-orbit-dot evebot-orbit-dot--3" />
    </div>
    <div className="evebot-shell">
      <div className="evebot-head">
        <div className="evebot-face">
          <div className="evebot-eye-row">
            <span className="evebot-eye evebot-eye--left" />
            <span className="evebot-eye evebot-eye--right" />
          </div>
          <div className="evebot-mouth">
            <span className="evebot-mouth-bar" />
            <span className="evebot-mouth-bar" />
            <span className="evebot-mouth-bar" />
          </div>
        </div>
      </div>
      <div className="evebot-body">
        <div className="evebot-arm evebot-arm--left" />
        <div className="evebot-torso" />
        <div className="evebot-arm evebot-arm--right" />
      </div>
    </div>
  </div>
);

export default EveBot;
