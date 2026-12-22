export const setupVisuals = async (page) => {
  await page.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const banner = document.createElement('div');
      banner.id = 'pw-action-banner';
      Object.assign(banner.style, {
        position: 'fixed',
        bottom: '16px',
        left: '16px',
        zIndex: '999999',
        background: 'rgba(0, 0, 0, 0.85)',
        color: '#fff',
        padding: '8px 14px',
        borderRadius: '8px',
        fontSize: '14px',
        fontFamily: 'sans-serif',
        pointerEvents: 'none',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        transition: 'opacity 0.2s',
      });
      banner.textContent = 'Starting test...';
      document.body.appendChild(banner);

      document.addEventListener('click', (e) => {
        const dot = document.createElement('div');
        Object.assign(dot.style, {
          position: 'fixed',
          left: `${e.clientX - 15}px`,
          top: `${e.clientY - 15}px`,
          width: '30px',
          height: '30px',
          borderRadius: '50%',
          border: '3px solid #ff3b30',
          background: 'rgba(255, 59, 48, 0.2)',
          zIndex: '999998',
          pointerEvents: 'none',
          transform: 'scale(0.8)',
          transition: 'all 0.35s ease-out',
        });
        document.body.appendChild(dot);
        requestAnimationFrame(() => {
          dot.style.transform = 'scale(1.6)';
          dot.style.opacity = '0';
        });
        setTimeout(() => dot.remove(), 400);
      }, true);
    });
  });
};

export const showAction = async (page, text) => {
  await page.evaluate((msg) => {
    const el = document.getElementById('pw-action-banner');
    if (el) el.textContent = msg;
  }, text);
};