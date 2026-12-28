// Shared drawing helpers of all arcade games. The stage is always 960 by 600.
export const W = 960, H = 600, TAU = Math.PI * 2, C = { bg: '#0b1230', bg2: '#1b1440', teal: '#5ae6d3', pink: '#ff6fb5', gold: '#ffc65c', blue: '#6fa8ff', cream: '#fbf1dc', red: '#ff7a68', green: '#7fe0a5' };
export const back = (c, a = C.bg, b = C.bg2) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); };
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, dot = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); };
export const txt = (c, t, x, y, s, f = C.cream, al = 'center') => { c.font = `600 ${s}px "Josefin Sans",Futura,sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y); };
export const glow = (c, col, b, f) => { c.save(); c.shadowColor = col; c.shadowBlur = b; f(); c.restore(); };
