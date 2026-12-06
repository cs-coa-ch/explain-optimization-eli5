// English. The English texts of the page itself (keys in data-i18n) are read
// from index.html; this file holds the texts that the JavaScript draws or writes.
// Every other language (i18n/<code>.js) holds both kinds of keys.
//
// {name} is a placeholder the program fills in. HTML tags (<b>, <br>) must stay.
window.I18N = window.I18N || {};
I18N.en = {
  name: 'English',
  lang: 'en',       // the <html lang> value
  locale: 'en',     // for numbers: 1.5 vs 1,5
  t: {
    'lang.label': 'Language',
    'part.welcome': 'Welcome',
    'part.recap': 'What we learned',

    'start.found': 'Found the bottom!',

    'machine.in': 'in',
    'machine.out': 'out',
    'rule.x2p1': '× 2, then + 1',
    'rule.p10': '+ 10',
    'rule.sq': '× itself',
    'rule.p3': '+ 3',
    'rule.x3m2': '× 3, then − 2',
    'rule.dist': 'distance to 5, × itself',

    'guess.gives': '“{rule}” gives',
    'guess.machine': 'Machine gives',
    'guess.same': '✓ same',
    'guess.diff': '✗ different',
    'guess.win': 'You cracked it! The machine does × 3, then − 2. Finding a rule from examples is exactly what “learning” means for a computer.',
    'guess.lose': 'Not quite: some answers are different. Try another rule!',

    'picture.axisX': 'what goes in →',
    'picture.axisY': '↑ what comes out',
    'picture.dot': '{x} goes in  →  {y} comes out',
    'picture.many': 'Now lots of dots, close together…',
    'picture.valley': 'A valley! Which number gives the smallest answer?',
    'picture.line': 'A straight line!',

    'kick.start': 'The goal is {goal} m away. Pick a strength and kick!',
    'kick.moved': 'The goal moved to {goal} m. Start guessing again!',
    'kick.hit': 'GOAL! Strength {s} missed by 0 m, the smallest miss there is. You just did optimization!',
    'kick.miss': 'Strength {s}: the ball landed at {land} m. The goal is at {goal} m, so you missed by {miss} m.',
    'kick.soft': 'Too soft!',
    'kick.hard': 'Too hard!',
    'kick.goal': 'goal',
    'kick.missedBy': 'missed by {miss} m',
    'kick.chart': 'Miss chart',
    'kick.axisX': 'how hard you kick →',
    'kick.axisY': 'miss (m)',

    'hiker.at': 'You stand at <b>{x}</b>. Height here: <b>{h}</b>',
    'hiker.feet': 'Left foot ({xl}): <b>{l}</b> · Right foot ({xr}): <b>{r}</b>',
    'hiker.goLeft': 'The right foot is higher by <b>{d}</b>, so walk <b>left</b>.',
    'hiker.goRight': 'The left foot is higher by <b>{d}</b>, so walk <b>right</b>.',
    'hiker.size': 'Step size: {d} × {k} = <b>{s}</b>',
    'hiker.flat': 'Both feet are at the same height: the ground is flat!',
    'hiker.found': '<b>You found the bottom</b> at {x}, after {n} steps. Height here: {h}.',
    'hiker.downhill': 'downhill',
    'hiker.fog': 'thick fog: you can only feel the ground under your feet',

    'steps.tiny': 'Tiny steps',
    'steps.good': 'Good steps',
    'steps.giant': 'Giant steps',
    'steps.two': 'Two valleys',
    'steps.tinyEnd': 'So slow… still not there!',
    'steps.goodEnd': 'Made it in a few steps!',
    'steps.giantEnd': 'Whoops! Jumped right out!',
    'steps.twoEnd': 'Stuck in the small valley!',
    'steps.count': 'steps: {n}',

    'neuron.calc': 'Logs: {n} × {k} kg = <b>{a} kg</b> · Bottles: {m} × {j} kg = <b>{b} kg</b>',
    'neuron.total': 'The raft carries {a} + {b} = <b>{s} kg</b>',
    'neuron.floats': '40 kg or more: <b>it floats with a scout on it!</b>',
    'neuron.sinks': 'less than 40 kg: <b>it sinks!</b> It needs {more} kg more.',
    'neuron.logsShort': 'logs',
    'neuron.bottlesShort': 'bottles',
    'neuron.addUp': 'add up',
    'neuron.knob': 'knob',
    'neuron.carries': 'raft carries',
    'neuron.floatsShort': 'floats!',
    'neuron.sinksShort': 'sinks!',

    'learn.thLogs': 'Logs',
    'learn.thStones': 'Stones (kg)',
    'learn.thGuess': 'Neuron guesses',
    'learn.thMiss': 'Miss',
    'learn.state': 'Knob: <b>{k}</b> kg per log · Wrongness: <b>{w}</b> ({n} steps so far)',
    'learn.done': 'Knob: <b>{k}</b> · Wrongness: <b>{w}</b><br><b>The neuron learned it: one log carries 8 kg!</b>',
    'learn.left': 'Stone tests and guesses',
    'learn.axisX': 'logs →',
    'learn.axisY': '↑ kg carried',
    'learn.legend': '● stone test   ┆ miss',
    'learn.right': 'Wrongness for every knob',
    'learn.knobAxis': 'knob →',
    'learn.wrongAxis': '↑ wrongness',

    'network.in1': 'pointy ears?',
    'network.in2': 'whiskers?',
    'network.in3': 'barks?',
    'network.cat': 'cat',
    'network.dog': 'dog',
    'network.inTitle': 'what goes in',
    'network.outTitle': 'what comes out',

    'demo.msg': 'Practice rounds: <b>{n}</b> · Fish it gets right: <b>{ok} / {all}</b>',
    'demo.random': 'Random knobs: it is just guessing',
    'demo.wrong': 'wrongness',
    'demo.pause': 'Pause',
  },
};
