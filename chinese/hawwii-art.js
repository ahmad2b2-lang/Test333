// Hawwii character art (Afaan Oromoo path): one Oromo woman (about 35) in the same flat vector style as 小月.
// Braided hair, white cotton dress with a coloured woven border, bead necklace.
// hawwiiArt(mood, { crop: 'bust' | 'head', bg: true }) returns an <svg> string.
// Moods: smile, happy, wink, think, wow, sleepy. Poses (bust only): wave, coffee, cheer.
(function () {
  const C = {
    skin: '#9b6542', skinSh: '#7e4d30', blush: '#b4573f', hair: '#191110', hairHi: '#3b2b25',
    brow: '#191110', lip: '#7d3f2d', lipIn: '#4a1e17', mouth: '#5b2a1f', eye: '#191110', iris: '#3a2116',
    dress: '#fbf7ef', dressSh: '#e9e1d2', dressHi: '#ffffff',
    red: '#c0392b', black: '#2b2420', gold: '#e0a526', green: '#3d8b4f',
    bead1: '#d9822b', bead2: '#b2362a', cup: '#fffaf2', coffee: '#4a2a1a', bg: '#f3e3cf',
  };
  let uid = 0;

  function eyes(m, id) {
    const L = 84, R = 116, Y = 93;
    const almond = (x) => `M${x - 10} ${Y} Q${x} ${Y - 9.5} ${x + 10} ${Y} Q${x} ${Y + 6.5} ${x - 10} ${Y} Z`;
    const lid = (x) => `<path d="M${x - 11} ${Y + 0.5} Q${x} ${Y - 10.5} ${x + 11} ${Y - 0.5}" fill="none" stroke="${C.eye}" stroke-width="2.3" stroke-linecap="round"/>`;
    const open = (x, dx = 0, dy = 0, r = 5.6) => `<clipPath id="e${id}${x}"><path d="${almond(x)}"/></clipPath>
      <path d="${almond(x)}" fill="#fffaf3"/>
      <g clip-path="url(#e${id}${x})"><circle cx="${x + dx}" cy="${Y - 1 + dy}" r="${r}" fill="${C.iris}"/><circle cx="${x + dx}" cy="${Y - 1 + dy}" r="${r * 0.55}" fill="${C.eye}"/>
      <circle cx="${x + dx + 1.9}" cy="${Y - 2.9 + dy}" r="1.7" fill="#fff"/></g>${lid(x)}
      <path d="M${x + 10} ${Y - 1.5} l3 -2.6" stroke="${C.eye}" stroke-width="2" stroke-linecap="round"/>`;
    const arc = (x) => `<path d="M${x - 9} ${Y + 1} Q${x} ${Y - 7.5} ${x + 9} ${Y + 1}" fill="none" stroke="${C.eye}" stroke-width="2.9" stroke-linecap="round"/>`;
    const sleepy = (x) => `<path d="M${x - 9} ${Y} Q${x} ${Y + 4.5} ${x + 9} ${Y}" fill="none" stroke="${C.eye}" stroke-width="2.7" stroke-linecap="round"/>`;
    switch (m) {
      case 'happy': case 'cheer': return arc(L) + arc(R);
      case 'wink': return open(L) + arc(R);
      case 'think': return open(L, 3, -2.5) + open(R, 3, -2.5);
      case 'wow': return open(L, 0, 0, 4.4) + open(R, 0, 0, 4.4);
      case 'sleepy': return sleepy(L) + sleepy(R);
      default: return open(L) + open(R);
    }
  }
  function brows(m) {
    const b = (d) => `<path d="${d}" fill="none" stroke="${C.brow}" stroke-width="2.8" stroke-linecap="round"/>`;
    switch (m) {
      case 'wow': return b('M74 76 Q84 69 94 74') + b('M106 74 Q116 69 126 76');
      case 'think': return b('M74 79 Q84 75 94 78') + b('M106 76 Q116 70 126 76');
      case 'sleepy': return b('M74 81 Q84 78 94 81') + b('M106 81 Q116 78 126 81');
      default: return b('M74 79 Q84 74 94 78') + b('M106 78 Q116 74 126 79');
    }
  }
  function mouth(m) {
    // natural lips, no lipstick: soft line, fuller lower lip in a slightly deeper skin tone
    const line = (d, w = 2.3) => `<path d="${d}" fill="none" stroke="${C.mouth}" stroke-width="${w}" stroke-linecap="round"/>`;
    const lower = (d) => `<path d="${d}" fill="${C.lip}" opacity=".5"/>`;
    switch (m) {
      case 'happy': case 'cheer':
        return `<path d="M90 115.5 Q100 117.2 110 115.5 Q108.5 126.5 100 126.5 Q91.5 126.5 90 115.5 Z" fill="${C.lipIn}"/><path d="M91.5 116 Q100 117.5 108.5 116 L108 118.6 Q100 119.8 92 118.6 Z" fill="#fff"/><path d="M94.5 123.6 Q100 127 105.5 123.6 Q100 125.2 94.5 123.6Z" fill="#a4564a"/>`;
      case 'wow': return `<ellipse cx="100" cy="120" rx="4" ry="4.8" fill="${C.lipIn}"/>`;
      case 'think': return line('M94.5 120 Q100 118.4 106.5 118.4');
      case 'sleepy': return line('M95.5 119.5 Q100 121 104.5 119.5', 2.1);
      case 'wink': return line('M92.5 118 Q100 123 108.5 116.5') + lower('M95.5 121.6 Q100 125 104.5 121.4 Q100 122.8 95.5 121.6Z');
      default: return line('M92 117.5 Q100 123.4 108 117.5') + lower('M95.5 122 Q100 125.4 104.5 122 Q100 123.2 95.5 122Z');
    }
  }
  // one hanging braid: a column of overlapping ovals
  function braid(x, y, n, sway = 0) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const cx = x + Math.sin(i * 0.6) * sway, cy = y + i * 7.2;
      s += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="4.4" ry="4.6" fill="${C.hair}"/><path d="M${(cx - 3).toFixed(1)} ${(cy - 1.5).toFixed(1)} q3 2.6 6 0" fill="none" stroke="${C.hairHi}" stroke-width="1.2" stroke-linecap="round"/>`;
    }
    return s + `<circle cx="${(x + Math.sin(n * 0.6) * sway).toFixed(1)}" cy="${(y + n * 7.2 - 2).toFixed(1)}" r="2.6" fill="${C.gold}"/>`;
  }
  function hairBack() {
    let s = `<path d="M61 100 C52 70 60 36 100 32 C140 36 148 70 139 100 C136 104 132 104 130 100 L70 100 C68 104 64 104 61 100 Z" fill="${C.hair}"/>`;
    // braids falling behind the shoulders
    s += braid(62, 92, 10, 1.5) + braid(70, 98, 10, -1) + braid(130, 98, 10, 1) + braid(138, 92, 10, -1.5);
    return s;
  }
  // woven border (tibeb-style): a band with a red/black/gold zigzag
  function band(d, w) {
    return `<path d="${d}" fill="none" stroke="${C.green}" stroke-width="${w + 2}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${d}" fill="none" stroke="${C.red}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${d}" fill="none" stroke="${C.gold}" stroke-width="${w * 0.42}" stroke-dasharray="3 3" stroke-linecap="butt"/>
      <path d="${d}" fill="none" stroke="${C.black}" stroke-width="${w * 0.16}" stroke-dasharray="1.5 4.5" stroke-dashoffset="2"/>`;
  }
  function body() {
    let s = '';
    s += `<path d="M18 230 C20 192 42 170 80 161 L120 161 C158 170 180 192 182 230 Z" fill="${C.dress}"/>`;
    s += `<path d="M150 176 C166 186 176 204 180 230 L170 230 C166 206 158 190 146 180 Z" fill="${C.dressSh}" opacity=".9"/>`;
    s += `<path d="M50 176 C38 188 28 206 22 230 L30 230 C35 208 44 192 56 181 Z" fill="${C.dressSh}" opacity=".6"/>`;
    // woven border down the front
    s += band('M100 166 L100 232', 9);
    // small woven motifs on the shoulders
    s += band('M58 178 Q50 186 46 196', 5) + band('M142 178 Q150 186 154 196', 5);
    return s;
  }
  function neckCollar() {
    return `<path d="M88 118 L88 158 Q100 166 112 158 L112 118 Z" fill="${C.skin}"/>
      <path d="M88 132 Q100 142 112 132 L112 140 Q100 148 88 140 Z" fill="${C.skinSh}" opacity=".7"/>
      <path d="M78 160 Q100 176 122 160 L126 164 Q100 184 74 164 Z" fill="${C.dress}"/>
      ${band('M76 162 Q100 180 124 162', 6)}
      ${[...Array(9)].map((_, i) => { const t = (i + 0.5) / 9, x = 86 + 28 * t, y = 150 + Math.sin(t * Math.PI) * 9; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" fill="${i % 2 ? C.bead2 : C.bead1}"/>`; }).join('')}`;
  }
  function face(m, id) {
    const happy = m === 'happy' || m === 'cheer';
    return `<ellipse cx="61" cy="98" rx="6" ry="8.5" fill="${C.skin}"/><ellipse cx="139" cy="98" rx="6" ry="8.5" fill="${C.skin}"/>
      <circle cx="61" cy="110" r="4.6" fill="none" stroke="${C.gold}" stroke-width="1.8"/><circle cx="139" cy="110" r="4.6" fill="none" stroke="${C.gold}" stroke-width="1.8"/>
      <path d="M100 135 C82 135 67 122 64 102 C61 82 63 60 77 50 C87 43 113 43 123 50 C137 60 139 82 136 102 C133 122 118 135 100 135 Z" fill="${C.skin}"/>
      <ellipse cx="78" cy="108" rx="7.5" ry="4.2" fill="${C.blush}" opacity="${happy ? .32 : .14}"/>
      <ellipse cx="122" cy="108" rx="7.5" ry="4.2" fill="${C.blush}" opacity="${happy ? .32 : .14}"/>
      ${eyes(m, id)}${brows(m)}
      <path d="M99 99 Q96.5 106.5 99 109 Q101.5 110 104.5 108.2" fill="none" stroke="${C.skinSh}" stroke-width="2.2" stroke-linecap="round"/>
      ${mouth(m)}
      <path d="M63 94 C58 62 74 38 100 38 C126 38 142 62 137 94 C133 78 126 66 116 61 C108 57 92 57 84 61 C74 66 67 78 63 94 Z" fill="${C.hair}"/>
      ${[-24, -12, 0, 12, 24].map((dx) => `<path d="M${100 + dx * 1.05} 59 Q${100 + dx * 0.9} 48 ${100 + dx * 0.55} 37" fill="none" stroke="${C.hairHi}" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>`).join('')}
      <path d="M72 70 Q69 60 72 50 M128 70 Q131 60 128 50" fill="none" stroke="${C.hairHi}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
  }
  function hand(x, y, rot) {
    return `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-9" y="-24" width="5.4" height="16" rx="2.7" fill="${C.skin}"/><rect x="-3.4" y="-27" width="5.4" height="19" rx="2.7" fill="${C.skin}"/>
      <rect x="2.2" y="-25.5" width="5.4" height="17" rx="2.7" fill="${C.skin}"/><rect x="7.6" y="-21" width="5" height="13" rx="2.5" fill="${C.skin}"/>
      <rect x="-15" y="-10" width="5.4" height="13" rx="2.7" fill="${C.skin}" transform="rotate(-40 -12 -4)"/>
      <path d="M-10 -12 Q-10 6 1 6 Q12 6 12.6 -12 Z" fill="${C.skin}"/></g>`;
  }
  function pose(p) {
    if (p === 'wave') return `<path d="M150 178 C160 168 166 156 170 146 L184 150 C180 164 172 180 164 192 Z" fill="${C.dress}"/>${band('M169 147 L184 151', 4)}${hand(178, 140, 14)}
      <path d="M192 110 q6 4 4 12 M188 102 q10 6 8 20" fill="none" stroke="${C.gold}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
    if (p === 'cheer') return `<path d="M150 178 C158 164 164 150 168 138 L182 142 C178 158 172 176 164 192 Z" fill="${C.dress}"/><path d="M50 178 C42 164 36 150 32 138 L18 142 C22 158 28 176 36 192 Z" fill="${C.dress}"/>
      ${band('M167 139 L182 143', 4)}${band('M33 139 L18 143', 4)}
      <g transform="translate(176 126)"><circle r="12" fill="${C.skin}"/><path d="M-8 -6 q8 -6 16 0" stroke="${C.skinSh}" stroke-width="1.6" fill="none"/></g>
      <g transform="translate(24 126)"><circle r="12" fill="${C.skin}"/><path d="M-8 -6 q8 -6 16 0" stroke="${C.skinSh}" stroke-width="1.6" fill="none"/></g>
      ${[[18, 96], [184, 94], [30, 80], [172, 76]].map(([x, y], i) => `<path d="M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z" fill="${i % 2 ? C.gold : C.red}"/>`).join('')}`;
    if (p === 'coffee') return `<path d="M54 196 C66 200 76 206 84 212 L80 230 L40 230 Z" fill="${C.dressSh}"/><path d="M146 196 C134 200 124 206 116 212 L120 230 L160 230 Z" fill="${C.dressSh}"/>
      <path d="M100 168 q-6 -10 0 -18 q6 -8 0 -16" fill="none" stroke="#c9bfb3" stroke-width="2.4" stroke-linecap="round" opacity=".8" transform="translate(-6 36)"/>
      <path d="M100 168 q-6 -10 0 -18 q6 -8 0 -16" fill="none" stroke="#c9bfb3" stroke-width="2.4" stroke-linecap="round" opacity=".6" transform="translate(6 32)"/>
      <path d="M86 204 L114 204 L110 224 Q100 228 90 224 Z" fill="${C.cup}"/><path d="M87.2 210 L112.8 210 L112 214 L88 214 Z" fill="${C.red}"/>
      <ellipse cx="100" cy="204" rx="14" ry="3.4" fill="#e7dccd"/><ellipse cx="100" cy="204" rx="11.5" ry="2.3" fill="${C.coffee}"/>
      <ellipse cx="84" cy="218" rx="8" ry="10" fill="${C.skin}"/><ellipse cx="116" cy="218" rx="8" ry="10" fill="${C.skin}"/>`;
    return '';
  }
  window.hawwiiArt = function (mood = 'smile', o = {}) {
    const id = 'h' + (uid++);
    const p = ['wave', 'coffee', 'tea', 'cheer'].includes(mood) ? (mood === 'tea' ? 'coffee' : mood) : '';
    const m = p === 'wave' ? 'smile' : p === 'coffee' ? 'wink' : p === 'cheer' ? 'cheer' : mood;
    const head = o.crop === 'head';
    const vb = head ? '40 20 120 120' : '0 0 200 230';
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" class="${o.cls || ''}" aria-hidden="true">`;
    if (o.bg) s += head ? `<circle cx="100" cy="80" r="60" fill="${o.bg === true ? C.bg : o.bg}"/>` : `<circle cx="100" cy="118" r="98" fill="${o.bg === true ? C.bg : o.bg}"/>`;
    if (head && o.bg) s += `<clipPath id="c${id}"><circle cx="100" cy="80" r="60"/></clipPath><g clip-path="url(#c${id})">`;
    if (!head && o.bg) s += `<clipPath id="c${id}"><path d="M-20 -20 H220 V118 H198 A98 98 0 0 1 2 118 H-20 Z"/></clipPath><g clip-path="url(#c${id})">`;
    s += hairBack() + body() + neckCollar() + face(m, id) + (head ? '' : pose(p));
    if (o.bg) s += '</g>';
    return s + '</svg>';
  };
  window.HAWWII_MOODS = ['smile', 'happy', 'wink', 'think', 'wow', 'sleepy', 'wave', 'coffee', 'cheer'];
})();
