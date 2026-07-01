
var juego = new Phaser.Game(290, 540, Phaser.CANVAS, 'bloque_juego');

var fondo, carro, cursores;
var enemigos, gasolinas;
var timerEnemigo, timerEnemigo2, timerGas;
var score, vidas, nivel;
var textoScore, textoVidas, textoNivel;
var gameActivo;
var audioCtx;

// MUSICA
var audioCtx;
var motorSource = null;
var musicaSource = null;
var musicaActiva = false;

function initAudio() {
  try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
}

function playTone(freq, dur, type, vol) {
  if (!audioCtx) return;
  try {
    var osc  = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(vol || 0.3, audioCtx.currentTime);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.stop(audioCtx.currentTime + dur);
  } catch(e) {}
}

var beatIndex  = 0;
var beatTimer  = null;

var melodia = [
  [330, 0.12, 'square'],
  [330, 0.12, 'square'],
  [392, 0.18, 'square'],
  [330, 0.12, 'square'],
  [294, 0.12, 'square'],
  [262, 0.22, 'square'],
  [0,   0.10],
  [392, 0.12, 'square'],
  [392, 0.12, 'square'],
  [440, 0.18, 'square'],
  [392, 0.12, 'square'],
  [349, 0.12, 'square'],
  [330, 0.22, 'square'],
  [0,   0.10],
  [523, 0.15, 'square'],
  [494, 0.10, 'square'],
  [466, 0.10, 'square'],
  [494, 0.15, 'square'],
  [0,   0.08],
  [392, 0.12, 'square'],
  [330, 0.12, 'square'],
  [294, 0.20, 'square'],
  [0,   0.10],
];

var bajos = [
  [80,  0.10, 'sawtooth'],
  [0,   0.10],
  [80,  0.08, 'sawtooth'],
  [0,   0.08],
  [100, 0.10, 'sawtooth'],
  [0,   0.10],
  [80,  0.10, 'sawtooth'],
  [0,   0.10],
  [80,  0.08, 'sawtooth'],
  [100, 0.08, 'sawtooth'],
  [0,   0.10],
  [120, 0.12, 'sawtooth'],
  [0,   0.08],
];

var bajosIndex = 0;

function tocarNota(nota, volumen) {
  if (!audioCtx || nota[0] === 0) return;
  try {
    var osc  = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    // Distorsión suave para sonido más rockero
    var wave = audioCtx.createWaveShaper();
    wave.curve = makeDistortionCurve(80);

    osc.type = nota[2] || 'square';
    osc.frequency.value = nota[0];
    osc.connect(wave);
    wave.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(volumen, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + nota[1]);
    osc.start();
    osc.stop(audioCtx.currentTime + nota[1] + 0.05);
  } catch(e) {}
}

function makeDistortionCurve(amount) {
  var n   = 256;
  var curve = new Float32Array(n);
  for (var i = 0; i < n; i++) {
    var x = (i * 2) / n - 1;
    curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

function tickMusica() {
  if (!musicaActiva) return;

  var nota  = melodia[beatIndex % melodia.length];
  var bajo  = bajos[bajosIndex % bajos.length];

  tocarNota(nota, 0.35);    
  tocarNota(bajo, 0.45);    

  // Bombo cada 4 beats
  if (beatIndex % 4 === 0) {
    playTone(60, 0.08, 'sine', 0.5);
  }
  // Hi-hat
  playTone(800 + Math.random() * 200, 0.04, 'triangle', 0.08);

  beatIndex++;
  bajosIndex++;

  var duracion = nota[1] || 0.12;
  beatTimer = setTimeout(tickMusica, duracion * 1000);
}

function iniciarMusica() {
  if (musicaActiva) return;
  musicaActiva = true;
  beatIndex    = 0;
  bajosIndex   = 0;
  tickMusica();
}

function detenerMusica() {
  musicaActiva = false;
  if (beatTimer) clearTimeout(beatTimer);
}

// ---- EFECTOS DE SONIDO ----
function sonidoColision() {
  playTone(120, 0.15, 'sawtooth', 0.6);
  setTimeout(function(){ playTone(80,  0.15, 'sawtooth', 0.5); }, 80);
  setTimeout(function(){ playTone(50,  0.20, 'sawtooth', 0.4); }, 160);
}

function sonidoGasolina() {
  playTone(660, 0.08, 'square', 0.35);
  setTimeout(function(){ playTone(880,  0.08, 'square', 0.35); }, 90);
  setTimeout(function(){ playTone(1046, 0.12, 'square', 0.35); }, 180);
}

function sonidoMotor() {
}

function sonidoNivel() {
  playTone(523, 0.12, 'square', 0.45);
  setTimeout(function(){ playTone(659, 0.12, 'square', 0.45); }, 130);
  setTimeout(function(){ playTone(784, 0.12, 'square', 0.45); }, 260);
  setTimeout(function(){ playTone(1046,0.25, 'square', 0.50); }, 390);
}

function sonidoVictoria() {
  detenerMusica();
  var notas = [523,659,784,1046,784,1046,1175,1046];
  notas.forEach(function(n, i){
    setTimeout(function(){ playTone(n, 0.18, 'square', 0.45); }, i * 140);
  });
}

// INICIO
var Portada = {
  preload: function() {
    juego.load.image('fondo',  'img/fondo.png');
    juego.load.image('ganar',  'img/ganar.png');
    juego.load.image('perder', 'img/perder.png');
  },

  create: function() {
    initAudio();

    var bg = juego.add.sprite(0, 0, 'fondo');
    bg.width  = 290;
    bg.height = 540;

    // BTN
    var btnBg = juego.add.graphics(0, 0);
    btnBg.beginFill(0xf6b11a);

    btnBg.drawRoundedRect(80, 475, 130, 37, 12);
    btnBg.endFill();
    btnBg.inputEnabled = true;
    btnBg.events.onInputDown.add(function() {
      juego.state.start('Juego');
    });

    juego.add.text(145, 495, 'JUGAR', {
      fontSize: '22px', fill: '#111', fontWeight: 'bold'
    }).anchor.set(0.5);
  }
};

// JUEGO
var Juego = {

  preload: function() {
    juego.load.image('bg',         'img/bg.png');
    juego.load.image('carro',      'img/carro.png');
    juego.load.image('carroMalo',  'img/carroMalo.png');
    juego.load.image('carroMalo1', 'img/carroMalo1.png');
    juego.load.image('gasolina',   'img/gas.png');
    juego.load.image('explosion',  'img/explosion.png');
  },

  create: function() {
    score  = 0;
    vidas  = 3;
    nivel  = 1;
    gameActivo = true;
    this.invencible = false;

//FONDO
    fondo = juego.add.tileSprite(0, 0, 290, 540, 'bg');

    enemigos = juego.add.group();
    juego.physics.arcade.enable(enemigos, true);
    enemigos.enableBody = true;
    enemigos.createMultiple(15, 'carroMalo');
    enemigos.setAll('anchor.x', 0.5);
    enemigos.setAll('anchor.y', 0.5);
    enemigos.setAll('outOfBoundsKill', true);
    enemigos.setAll('checkWorldBounds', true);

    gasolinas = juego.add.group();
    juego.physics.arcade.enable(gasolinas, true);
    gasolinas.enableBody = true;
    gasolinas.createMultiple(10, 'gasolina');
    gasolinas.setAll('anchor.x', 0.5);
    gasolinas.setAll('anchor.y', 0.5);
    gasolinas.setAll('outOfBoundsKill', true);
    gasolinas.setAll('checkWorldBounds', true);

    carro = juego.add.sprite(juego.width / 2, 470, 'carro');
    carro.anchor.setTo(0.5);
    juego.physics.arcade.enable(carro);

    var hudBg = juego.add.graphics(0, 0);
    hudBg.beginFill(0x000000, 0.5);
    hudBg.drawRect(0, 0, 290, 28);
    hudBg.endFill();

    textoScore = juego.add.text(6,   5, 'Gas: 0',   { fontSize:'13px', fill:'#f1c40f', fontWeight:'bold' });
    textoVidas = juego.add.text(105, 5, 'Vidas: 3', { fontSize:'13px', fill:'#e74c3c', fontWeight:'bold' });
    textoNivel = juego.add.text(208, 5, 'Nivel: 1', { fontSize:'13px', fill:'#2ecc71', fontWeight:'bold' });

    this.iniciarTimers(1500, 2000);

    iniciarMusica();
    cursores = juego.input.keyboard.createCursorKeys();
  },

  iniciarTimers: function(velEnemigo, velGas) {
    if (timerEnemigo)  juego.time.events.remove(timerEnemigo);
    if (timerEnemigo2) juego.time.events.remove(timerEnemigo2);
    if (timerGas)      juego.time.events.remove(timerGas);

    timerEnemigo = juego.time.events.loop(velEnemigo, this.crearCarroMalo,  this);
    timerGas     = juego.time.events.loop(velGas,     this.crearGasolina,   this);

    if (nivel === 2) {
      timerEnemigo2 = juego.time.events.loop(velEnemigo + 300, this.crearCarroMalo1, this);
    }
  },

  crearCarroMalo: function() {
    var posicion = Math.floor(Math.random() * 3) + 1;
    var enemigo  = enemigos.getFirstDead();
    if (!enemigo) return;
    enemigo.loadTexture('carroMalo');
    enemigo.physicsBodyType = Phaser.Physics.ARCADE;
    enemigo.reset(posicion * 73, 0);
    enemigo.body.velocity.y = (nivel === 1) ? 200 : 370;
    enemigo.anchor.setTo(0.5);
  },

  crearCarroMalo1: function() {
    var posicion = Math.floor(Math.random() * 3) + 1;
    var enemigo  = enemigos.getFirstDead();
    if (!enemigo) return;
    enemigo.loadTexture('carroMalo1');
    enemigo.physicsBodyType = Phaser.Physics.ARCADE;
    enemigo.reset(posicion * 73, 0);
    enemigo.body.velocity.y = 420;
    enemigo.anchor.setTo(0.5);
  },

  crearGasolina: function() {
    var posicion = Math.floor(Math.random() * 3) + 1;
    var gas      = gasolinas.getFirstDead();
    if (!gas) return;
    gas.physicsBodyType = Phaser.Physics.ARCADE;
    gas.reset(posicion * 73, 0);
    gas.body.velocity.y = (nivel === 1) ? 160 : 280;
    gas.anchor.setTo(0.5);
  },

  parpadear: function() {
    this.invencible = true;
    carro.alpha = 0.3;
    juego.time.events.add(500, function() {
      carro.alpha = 1;
      this.invencible = false;
    }, this);
  },

  //COLISION ENEMIGO
  chocarEnemigo: function(jugador, enemigo) {
    if (this.invencible) return; 

    var exp = juego.add.sprite(enemigo.x, enemigo.y, 'explosion');
    exp.anchor.set(0.5);
    juego.add.tween(exp)
      .to({ alpha: 0 }, 400, Phaser.Easing.Linear.None, true)
      .onComplete.add(function() { exp.destroy(); });

    enemigo.kill();
    sonidoColision();

    vidas--;
    textoVidas.setText('Vidas: ' + vidas);

    if (vidas <= 0) {
      gameActivo = false;
      carro.alpha = 1;
      juego.time.removeAll();
      juego.state.start('Perdiste');
      return;
    }

    this.parpadear();
  },

  // GASOLINA
  recogerGasolina: function(jugador, gas) {
    gas.kill();
    sonidoGasolina();
    score++;
    textoScore.setText('Gas: ' + score);

    // +1
    var popup = juego.add.text(gas.x, gas.y, '+1', {
      fontSize: '16px', fill: '#f1c40f', fontWeight: 'bold',
      stroke: '#000', strokeThickness: 3
    });
    popup.anchor.set(0.5);
    juego.add.tween(popup)
      .to({ y: gas.y - 50, alpha: 0 }, 600, Phaser.Easing.Linear.None, true)
      .onComplete.add(function() { popup.destroy(); });

    // NIVEL1
    if (score === 3 && nivel === 1) {
      nivel = 2;
      score = 0;
      textoNivel.setText('Nivel: 2');
      textoScore.setText('Gas: 0');
      sonidoNivel();

      var aviso = juego.add.text(145, 270, '¡NIVEL 2!\n¡Más rápido!', {
        fontSize: '22px', fill: '#f1c40f', fontWeight: 'bold',
        align: 'center', stroke: '#000', strokeThickness: 4
      });
      aviso.anchor.set(0.5);
      juego.add.tween(aviso)
        .to({ alpha: 0 }, 1500, Phaser.Easing.Linear.None, true)
        .onComplete.add(function() { aviso.destroy(); });

      this.parpadear();

      this.iniciarTimers(900, 1300);
      return;
    }

    //NIVEL2
    if (score >= 6 && nivel === 2) {
      gameActivo = false;
      carro.alpha = 1;
      juego.time.removeAll();
      juego.state.start('Ganaste');
    }
  },

  update: function() {
    if (!gameActivo) return;

    fondo.tilePosition.y += (nivel === 1) ? 4 : 7;

    if (cursores.right.isDown && carro.x < 265) carro.x += 5;
    else if (cursores.left.isDown  && carro.x > 25)  carro.x -= 5;
    if (cursores.up.isDown    && carro.y > 30)  carro.y -= 5;
    else if (cursores.down.isDown  && carro.y < 520) carro.y += 5;

    juego.physics.arcade.overlap(carro, enemigos,  this.chocarEnemigo,   null, this);
    juego.physics.arcade.overlap(carro, gasolinas, this.recogerGasolina, null, this);
  }
};

// GANAR
var Ganaste = {
  create: function() {
    detenerMusica();
    sonidoVictoria();

    var bg = juego.add.sprite(0, 0, 'ganar');
    bg.width  = 290;
    bg.height = 540;

    // BTN
    var btnBg = juego.add.graphics(0, 0);
    btnBg.beginFill(0x609c40);
    btnBg.drawRoundedRect(35, 458, 227, 60, 12);
    btnBg.endFill();
    btnBg.inputEnabled = true;
    btnBg.events.onInputDown.add(function() {
      score = 0;
      juego.state.start('Portada');
    });

    juego.add.text(145, 490, 'JUGAR DE NUEVO', {
      fontSize: '24px', fill: '#fff', fontWeight: 'bold'
    }).anchor.set(0.5);
  }
};

//PERDER
var Perdiste = {
  create: function() {
    detenerMusica();

    var bg = juego.add.sprite(0, 0, 'perder');
    bg.width  = 290;
    bg.height = 540;

    // BTN
    var btnBg = juego.add.graphics(0, 0);
    btnBg.beginFill(0xb41412);
    btnBg.drawRoundedRect(35, 458, 220, 60, 12);
    btnBg.endFill();
    btnBg.inputEnabled = true;
    btnBg.events.onInputDown.add(function() {
      score = 0;
      juego.state.start('Portada');
    });

    juego.add.text(145, 490, 'REINTENTAR', {
      fontSize: '24px', fill: '#fff', fontWeight: 'bold'
    }).anchor.set(0.5);
  }
};


juego.state.add('Portada', Portada);
juego.state.add('Juego',   Juego);
juego.state.add('Ganaste', Ganaste);
juego.state.add('Perdiste',Perdiste);

juego.state.start('Portada');