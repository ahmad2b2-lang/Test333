// 小月 character art: one woman (about 35), drawn in flat vector style, with moods and poses.
// tutorArt(mood, { crop: 'bust' | 'head', bg: true }) returns an <svg> string.
// Moods: smile, happy, wink, think, wow, sleepy, proud. Poses (bust only): wave, tea, cheer.
(function () {
  const C = {
    skin: '#f3cdaa', skinSh: '#e5ad87', blush: '#ee9a8c', hair: '#2a1d1b', hairHi: '#4a3530',
    brow: '#3a2723', lip: '#b9504b', lipIn: '#8e3433', eye: '#2a1d1b',
    robe: '#2b7a68', robeSh: '#23665a', robeHi: '#3a8f7b', trim: '#c8453b', gold: '#e2b552', pearl: '#fff8ec',
    jade: '#5fb59a', cup: '#fffaf2', cupBand: '#2b7a68', blossom: '#f3b7c0', blossomC: '#e9c46a', bg: '#f7e4df',
  };
  let uid = 0;

  function eyes(m, id) {
    const L = 84, R = 116, Y = 93;
    const almond = (x) => `M${x - 10} ${Y} Q${x} ${Y - 8.5} ${x + 10} ${Y} Q${x} ${Y + 5.5} ${x - 10} ${Y} Z`;
    const lid = (x) => `<path d="M${x - 11} ${Y + 0.5} Q${x} ${Y - 9.5} ${x + 11} ${Y - 0.5}" fill="none" stroke="${C.eye}" stroke-width="2.6" stroke-linecap="round"/>`;
    const lash = (x, dir) => `<path d="M${x + dir * 10} ${Y - 1} l${dir * 3} -2.5" stroke="${C.eye}" stroke-width="2" stroke-linecap="round"/>`;
    const open = (x, dx = 0, dy = 0, r = 5.2) => `<clipPath id="e${id}${x}"><path d="${almond(x)}"/></clipPath>
      <path d="${almond(x)}" fill="#fff"/>
      <g clip-path="url(#e${id}${x})"><circle cx="${x + dx}" cy="${Y - 1 + dy}" r="${r}" fill="#4b302a"/><circle cx="${x + dx}" cy="${Y - 1 + dy}" r="${r * 0.55}" fill="${C.eye}"/>
      <circle cx="${x + dx + 1.8}" cy="${Y - 2.8 + dy}" r="1.6" fill="#fff"/></g>${lid(x)}${lash(x, x < 100 ? -1 : 1)}`;
    const arc = (x) => `<path d="M${x - 9} ${Y + 1} Q${x} ${Y - 7} ${x + 9} ${Y + 1}" fill="none" stroke="${C.eye}" stroke-width="2.8" stroke-linecap="round"/>`;
    const sleepy = (x) => `<path d="M${x - 9} ${Y} Q${x} ${Y + 4.5} ${x + 9} ${Y}" fill="none" stroke="${C.eye}" stroke-width="2.6" stroke-linecap="round"/>${lash(x, x < 100 ? -1 : 1)}`;
    switch (m) {
      case 'happy': case 'cheer': return arc(L) + arc(R);
      case 'wink': return open(L) + arc(R);
      case 'think': return open(L, 3, -2.5) + open(R, 3, -2.5);
      case 'wow': return open(L, 0, 0, 4.2) + open(R, 0, 0, 4.2);
      case 'sleepy': return sleepy(L) + sleepy(R);
      case 'proud': return arc(L) + arc(R);
      default: return open(L) + open(R);
    }
  }
  function brows(m) {
    const b = (d) => `<path d="${d}" fill="none" stroke="${C.brow}" stroke-width="2.4" stroke-linecap="round"/>`;
    switch (m) {
      case 'wow': return b('M74 77 Q84 70 94 75') + b('M106 75 Q116 70 126 77');
      case 'think': return b('M74 80 Q84 76 94 79') + b('M106 77 Q116 71 126 77');
      case 'sleepy': return b('M74 82 Q84 79 94 82') + b('M106 82 Q116 79 126 82');
      default: return b('M74 80 Q84 75 94 79') + b('M106 79 Q116 75 126 80');
    }
  }
  function mouth(m) {
    switch (m) {
      case 'happy': case 'cheer': case 'proud':
        return `<path d="M89 114 Q100 115 111 114 Q110 127 100 127 Q90 127 89 114 Z" fill="${C.lipIn}"/><path d="M91 114.5 Q100 116 109 114.5 L108.5 117.5 Q100 119 91.5 117.5 Z" fill="#fff"/><path d="M93 124 Q100 128 107 124 Q100 126 93 124Z" fill="#e57f76"/>`;
      case 'wow': return `<ellipse cx="100" cy="119" rx="5" ry="6" fill="${C.lipIn}"/><ellipse cx="100" cy="121.5" rx="3" ry="2.2" fill="#e57f76"/>`;
      case 'think': return `<path d="M94 119 Q100 116.5 107 117.5 Q101 122 94 119 Z" fill="${C.lip}"/>`;
      case 'sleepy': return `<path d="M93 117.5 Q100 116.5 107 117.5 Q100 122.5 93 117.5 Z" fill="${C.lip}"/>`;
      case 'wink': return `<path d="M90 116 Q95 115 100 116.5 Q106 115 111 114.5 Q104 124.5 99 124 Q93 123 90 116 Z" fill="${C.lip}"/><path d="M90.5 116.3 Q100 119.5 110.5 114.8" fill="none" stroke="${C.lipIn}" stroke-width="1.4" stroke-linecap="round"/>`;
      default: return `<path d="M89.5 116 Q95 114.5 100 116 Q105 114.5 110.5 116 Q105 124.5 100 124.5 Q95 124.5 89.5 116 Z" fill="${C.lip}"/><path d="M90 116.3 Q100 120 110 116.3" fill="none" stroke="${C.lipIn}" stroke-width="1.4" stroke-linecap="round"/><path d="M96 121.6 Q100 123 104 121.6" fill="none" stroke="#e8857c" stroke-width="1.3" stroke-linecap="round"/>`;
    }
  }
  function blossom(x, y, s = 1) {
    let p = '';
    for (let i = 0; i < 5; i++) { const a = (i * 72 - 90) * Math.PI / 180; p += `<circle cx="${(x + Math.cos(a) * 4.2 * s).toFixed(1)}" cy="${(y + Math.sin(a) * 4.2 * s).toFixed(1)}" r="${3.4 * s}" fill="${C.blossom}"/>`; }
    return p + `<circle cx="${x}" cy="${y}" r="${1.8 * s}" fill="${C.blossomC}"/>`;
  }
  function body(pose) {
    let s = '';
    // torso with qipao-style top
    s += `<path d="M18 230 C20 192 42 170 80 161 L120 161 C158 170 180 192 182 230 Z" fill="${C.robe}"/>`;
    s += `<path d="M150 176 C166 186 176 204 180 230 L170 230 C166 206 158 190 146 180 Z" fill="${C.robeSh}" opacity=".6"/>`;
    s += `<path d="M50 176 C38 188 28 206 22 230 L30 230 C35 208 44 192 56 181 Z" fill="${C.robeHi}" opacity=".5"/>`;
    // front opening (大襟) with red piping and frog buttons
    s += `<path d="M100 168 C92 175 80 180 60 184" fill="none" stroke="${C.trim}" stroke-width="3.2" stroke-linecap="round"/>`;
    const frog = (x, y) => `<g transform="translate(${x} ${y}) rotate(-12)"><rect x="-6" y="-1.6" width="12" height="3.2" rx="1.6" fill="${C.gold}"/><circle cx="-6.5" cy="0" r="2.3" fill="${C.gold}"/><circle cx="6.5" cy="0" r="2.3" fill="${C.gold}"/></g>`;
    s += frog(90, 176) + frog(74, 182);
    // embroidery
    s += `<path d="M124 216 Q134 212 140 204 M140 204 Q146 210 150 214" stroke="#1f5c4f" stroke-width="1.6" fill="none" stroke-linecap="round"/>` + blossom(140, 202, 1.05) + blossom(152, 215, .8);
    return s;
  }
  function neckCollar() {
    return `<path d="M88 118 L88 158 Q100 166 112 158 L112 118 Z" fill="${C.skin}"/>
      <path d="M88 132 Q100 142 112 132 L112 140 Q100 148 88 140 Z" fill="${C.skinSh}" opacity=".7"/>
      <path d="M85 143 Q91 149 98.5 150.5 L98.5 168 Q87 167 85 157 Z" fill="${C.robeSh}"/>
      <path d="M115 143 Q109 149 101.5 150.5 L101.5 168 Q113 167 115 157 Z" fill="${C.robeSh}"/>
      <path d="M85 143 Q91 149 98.5 150.5 M115 143 Q109 149 101.5 150.5" fill="none" stroke="${C.trim}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M85 143 L85 157 M115 143 L115 157" stroke="${C.trim}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  function hairBack() {
    return `<circle cx="128" cy="38" r="20" fill="${C.hair}"/>
      <path d="M118 30 Q128 24 140 32" fill="none" stroke="${C.hairHi}" stroke-width="2.5" stroke-linecap="round"/>
      <g><line x1="108" y1="22" x2="156" y2="50" stroke="${C.gold}" stroke-width="3" stroke-linecap="round"/><circle cx="157" cy="51" r="4.2" fill="${C.jade}"/><circle cx="155.8" cy="49.8" r="1.3" fill="#fff" opacity=".7"/>
      <path d="M157 55 Q156 64 159 70" stroke="${C.trim}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M154 55 Q151 63 152 69" stroke="${C.trim}" stroke-width="2" fill="none" stroke-linecap="round"/></g>
      <path d="M61 100 C53 72 59 38 100 34 C141 38 147 72 139 100 C136 104 132 104 130 100 L70 100 C68 104 64 104 61 100 Z" fill="${C.hair}"/>`;
  }
  function face(m, id) {
    return `<ellipse cx="61" cy="98" rx="6" ry="8.5" fill="${C.skin}"/><ellipse cx="139" cy="98" rx="6" ry="8.5" fill="${C.skin}"/>
      <path d="M61 106 L61 112" stroke="${C.gold}" stroke-width="1.4"/><circle cx="61" cy="115" r="3.3" fill="${C.jade}"/>
      <path d="M139 106 L139 112" stroke="${C.gold}" stroke-width="1.4"/><circle cx="139" cy="115" r="3.3" fill="${C.jade}"/>
      <path d="M100 135 C82 135 67 122 64 102 C61 82 63 60 77 50 C87 43 113 43 123 50 C137 60 139 82 136 102 C133 122 118 135 100 135 Z" fill="${C.skin}"/>
      <ellipse cx="78" cy="108" rx="7.5" ry="4.2" fill="${C.blush}" opacity="${m === 'happy' || m === 'cheer' || m === 'proud' ? .6 : .38}"/>
      <ellipse cx="122" cy="108" rx="7.5" ry="4.2" fill="${C.blush}" opacity="${m === 'happy' || m === 'cheer' || m === 'proud' ? .6 : .38}"/>
      ${eyes(m, id)}${brows(m)}
      <path d="M100 99 Q98 106 100.5 108.5 Q102 109 103 108" fill="none" stroke="${C.skinSh}" stroke-width="2" stroke-linecap="round"/>
      ${mouth(m)}
      <path d="M63 96 C58 66 72 42 102 40 C128 40 142 58 139 88 C134 72 124 62 110 58 C104 68 92 75 76 77 C70 80 66 87 63 96 Z" fill="${C.hair}"/>
      <path d="M84 50 Q98 44 114 47" fill="none" stroke="${C.hairHi}" stroke-width="3" stroke-linecap="round" opacity=".9"/>
      <path d="M137 86 C138 76 134 66 127 60" fill="none" stroke="${C.hairHi}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  }
  function hand(x, y, rot) {
    return `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-9" y="-24" width="5.4" height="16" rx="2.7" fill="${C.skin}"/><rect x="-3.4" y="-27" width="5.4" height="19" rx="2.7" fill="${C.skin}"/>
      <rect x="2.2" y="-25.5" width="5.4" height="17" rx="2.7" fill="${C.skin}"/><rect x="7.6" y="-21" width="5" height="13" rx="2.5" fill="${C.skin}"/>
      <rect x="-15" y="-10" width="5.4" height="13" rx="2.7" fill="${C.skin}" transform="rotate(-40 -12 -4)"/>
      <path d="M-10 -12 Q-10 6 1 6 Q12 6 12.6 -12 Z" fill="${C.skin}"/></g>`;
  }
  function pose(p) {
    if (p === 'wave') return `<path d="M150 178 C160 168 166 156 170 146 L184 150 C180 164 172 180 164 192 Z" fill="${C.robe}"/><path d="M168 146 L185 151" stroke="${C.trim}" stroke-width="3" stroke-linecap="round"/>${hand(178, 140, 14)}
      <path d="M192 110 q6 4 4 12 M188 102 q10 6 8 20" fill="none" stroke="${C.gold}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
    if (p === 'cheer') return `<path d="M150 178 C158 164 164 150 168 138 L182 142 C178 158 172 176 164 192 Z" fill="${C.robe}"/><path d="M50 178 C42 164 36 150 32 138 L18 142 C22 158 28 176 36 192 Z" fill="${C.robe}"/>
      <path d="M166 138 L183 143" stroke="${C.trim}" stroke-width="3" stroke-linecap="round"/><path d="M34 138 L17 143" stroke="${C.trim}" stroke-width="3" stroke-linecap="round"/>
      <g transform="translate(176 126)"><circle r="12" fill="${C.skin}"/><path d="M-8 -6 q8 -6 16 0" stroke="${C.skinSh}" stroke-width="1.6" fill="none"/></g>
      <g transform="translate(24 126)"><circle r="12" fill="${C.skin}"/><path d="M-8 -6 q8 -6 16 0" stroke="${C.skinSh}" stroke-width="1.6" fill="none"/></g>
      ${[[18, 96], [184, 94], [30, 80], [172, 76]].map(([x, y], i) => `<path d="M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z" fill="${i % 2 ? C.gold : C.trim}"/>`).join('')}`;
    if (p === 'tea') return `<path d="M54 196 C66 200 76 206 84 212 L80 230 L40 230 Z" fill="${C.robeSh}"/><path d="M146 196 C134 200 124 206 116 212 L120 230 L160 230 Z" fill="${C.robeSh}"/>
      <path d="M100 168 q-6 -10 0 -18 q6 -8 0 -16" fill="none" stroke="#c9bfb3" stroke-width="2.4" stroke-linecap="round" opacity=".8" transform="translate(-8 34)"/>
      <path d="M100 168 q-6 -10 0 -18 q6 -8 0 -16" fill="none" stroke="#c9bfb3" stroke-width="2.4" stroke-linecap="round" opacity=".6" transform="translate(6 30)"/>
      <path d="M80 200 L120 200 L116 224 Q100 230 84 224 Z" fill="${C.cup}"/><path d="M81.5 208 L118.5 208 L117.6 213 L82.4 213 Z" fill="${C.cupBand}"/>
      <ellipse cx="100" cy="200" rx="20" ry="4" fill="#e7dccd"/><ellipse cx="100" cy="200" rx="16" ry="2.6" fill="#b9c98e"/>
      <ellipse cx="80" cy="216" rx="8" ry="10" fill="${C.skin}"/><ellipse cx="120" cy="216" rx="8" ry="10" fill="${C.skin}"/>`;
    return '';
  }
  window.tutorArt = function (mood = 'smile', o = {}) {
    const id = 't' + (uid++);
    const p = ['wave', 'tea', 'cheer'].includes(mood) ? mood : '';
    const m = p === 'wave' ? 'smile' : p === 'tea' ? 'wink' : p === 'cheer' ? 'cheer' : mood;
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
  window.TUTOR_MOODS = ['smile', 'happy', 'wink', 'think', 'wow', 'sleepy', 'wave', 'tea', 'cheer'];
})();
