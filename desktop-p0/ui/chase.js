// The mouse shares the runner poses, sleep animation and eco frames with pets.js.
function createMouse() {
  const coat = '#757fa7', pink = '#ffadad', ink = '#282642';
  return petNode('svg', { class: 'pet', 'data-kind': 'mouse', viewBox: '0 -8 74 54' }, [
    petEllipse(39, 44, 21, 1.7, ink, { opacity: .16 }),
    petNode('g', { class: 'pet-bob' }, [
      petStroke('M22 31 C9 38 15 19 4 23', '#db818a', 2.5, { class: 'pet-tail' }),
      petLeg(29, pink, 'pet-leg-a'), petLeg(45, pink, 'pet-leg-b'),
      petEllipse(35, 28, 17, 11, coat),
      petEllipse(37, 34, 12, 5, '#ece9ff'),
      petNode('g', { class: 'pet-head' }, [
        petEllipse(53, 14, 7, 7, '#5b658a'),
        petPath('M36 24 Q45 6 58 20 L66 27 Q61 36 42 34Z', coat),
        petEllipse(40, 15, 10, 10, coat), petEllipse(40, 15, 7, 7, pink),
        petEllipse(54, 23, 2.6, 3.2, ink, { class: 'pet-eyes-open' }),
        petEllipse(55, 22, 1, 1, 'white', { class: 'pet-eyes-open' }),
        petStroke('M51 23 Q54 26 57 23', ink, 1.8, { class: 'pet-eyes-closed' }),
        petEllipse(65, 27, 2.6, 2.2, ink), petEllipse(49, 28, 3, 1.8, pink),
        petStroke('M56 29 l-5 1 M57 31 l-4 2', ink, .8),
      ]),
    ]),
    petStroke('M57 7 h5 l-5 5 h5 M64 -2 h6 l-6 6 h6', '#7263aa', 2, { class: 'pet-sleep pet-z' }),
  ]);
}
function createChase(provider) {
  const scene = document.createElement('div');
  scene.className = 'chase';
  scene.dataset.provider = provider;
  scene.setAttribute('aria-hidden', 'true');
  const pair = document.createElement('div');
  pair.className = 'chase-pair';
  const cat = createPetKind('cat'), mouse = createMouse();
  cat.append(petNode('g', { class: 'chase-snack' }, [
    petPath('M45 32 L52 37 Q63 26 72 37 Q63 47 52 39 L45 44Z', '#248b9b'),
    petEllipse(66, 36, 1.4, 1.4, '#fff'),
    petStroke('M48 44 H70', '#ad6942', 2),
  ]));
  mouse.append(petNode('g', { class: 'chase-snack' }, [
    petPath('M52 36 L68 26 L72 43 H52Z', '#ffd84d', { stroke: '#e48b27', 'stroke-width': 1.4 }),
    petEllipse(65, 34, 2.5, 2.5, '#e48b27'), petEllipse(58, 39, 2, 2, '#e48b27'),
  ]));
  pair.append(cat, mouse);
  scene.append(pair);
  return scene;
}
function chaseActivity(provider, entry, rate, now) {
  // A second quota can still be in use after the primary one has run out.
  if (rate > 0) return { cat: 'run', mouse: 'run' };
  if (entry?.state === 'exhausted') return { cat: 'tired', mouse: 'sleep' };
  const step = (Math.floor(now / 12000) + hamsterHash(provider)) % 4;
  return { cat: step === 1 ? 'eat' : 'sleep', mouse: step === 3 ? 'eat' : 'sleep' };
}
function updateChase(scene, entry, rate, now) {
  const { cat, mouse } = chaseActivity(scene.dataset.provider, entry, rate, now);
  const act = rate > 0 ? 'run' : 'rest';
  if (scene.dataset.act !== act) scene.dataset.act = act;
  updatePet(scene.querySelector('[data-kind="cat"]'), cat, rate);
  updatePet(scene.querySelector('[data-kind="mouse"]'), mouse, rate);
  const lap = petStrideSeconds(rate) * 8 + 's';
  if (scene.style.getPropertyValue('--lap') !== lap) scene.style.setProperty('--lap', lap);
}
