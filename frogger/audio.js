const MUSIC = { HomeScreen: 'HomeScreen', MainSoundtrack: 'MainSoundtrack', GameOver: 'GameOver' }
const SFX = {
  Hop: 'Hop',
  DieOnLand: 'DieOnLand',
  Drown: 'Drown',
  Homed: 'Homed',
  TimeWarning: 'TimeWarning',
}

const SOUNDS = {}
let currentMusic = null

function loadSounds() {
  for (const name of [...Object.keys(MUSIC), ...Object.keys(SFX)]) {
    SOUNDS[name] = new Audio(`../music/${name}.mp3`)
    SOUNDS[name].preload = 'auto'
  }
}

function playAudio(audio) {
  audio.currentTime = 0
  audio.play().catch(() => {})
}

function playMusic(name, loop = true) {
  const next = SOUNDS[name]
  if (next == currentMusic && !next.paused) return
  stopMusic()
  currentMusic = next
  currentMusic.loop = loop
  playAudio(currentMusic)
}

function stopMusic() {
  if (currentMusic != null) currentMusic.pause()
  currentMusic = null
}

function resumeMusic() {
  if (currentMusic != null && currentMusic.paused && currentMusic.loop)
    currentMusic.play().catch(() => {})
}

function playSound(name) {
  playAudio(SOUNDS[name])
}

function resetAudioForTest() {
  currentMusic = null
}
