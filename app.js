/* Pixora — free open-source AI image generator
   Calls the public Pollinations image API directly from the browser. */
(() => {
  'use strict';

  const API_BASE = 'https://image.pollinations.ai/prompt/';
  const MIN_GAP_MS = 46000; // anonymous free tier: ~1 image per 45 seconds
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const form = $('#genForm');
  const promptEl = $('#prompt');
  const charCount = $('#charCount');
  const styleChips = $('#styleChips');
  const ratioEl = $('#ratio');
  const countEl = $('#count');
  const seedEl = $('#seed');
  const generateBtn = $('#generateBtn');
  const btnLabel = $('.btn-label', generateBtn);
  const spinner = $('.btn-spinner', generateBtn);
  const resultsEmpty = $('#resultsEmpty');
  const resultsGrid = $('#resultsGrid');
  const resultsActions = $('#resultsActions');
  const againBtn = $('#againBtn');
  const clearBtn = $('#clearBtn');
  const surpriseBtn = $('#surpriseBtn');
  const ideas = $('#promptIdeas');

  const SURPRISES = [
    'A lighthouse on a cliff at golden hour, dramatic clouds, cinematic',
    'A bowl of ramen on a wooden table, steam rising, soft window light',
    'An astronaut riding a horse on Mars, digital painting',
    'A cozy bookstore with a cat sleeping on a stack of books',
    'A glass terrarium with a tiny glowing forest inside',
    'A classic blue and orange sneaker floating over a podium, product shot',
    'A misty mountain lake at dawn, reflection, ultra detailed landscape',
    'A robot watering plants in a sunlit greenhouse, 3D render',
    'A hot air balloon festival above a patchwork of fields, aerial view',
    'A retro orange camper van parked by the ocean at sunset'
  ];

  const state = { style: 'none', busy: false, lastRequestAt: 0 };
  let runId = 0;

  /* ---------- helpers ---------- */
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const randomSeed = () => Math.floor(Math.random() * 1000000000);
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function buildPrompt() {
    const base = promptEl.value.trim();
    const parts = [base];
    if (state.style && state.style !== 'none') parts.push(state.style);
    return parts.filter(Boolean).join(', ');
  }

  function buildUrl(prompt, { width, height, seed }) {
    const params = new URLSearchParams({
      width: String(width),
      height: String(height),
      seed: String(seed),
      nologo: 'true'
    });
    return API_BASE + encodeURIComponent(prompt) + '?' + params.toString();
  }

  function ratioKind(ratio) {
    const [w, h] = ratio.split('x').map(Number);
    if (w > h) return 'wide';
    if (h > w) return 'tall';
    return 'square';
  }

  /* ---------- UI state ---------- */
  function setBusy(busy) {
    state.busy = busy;
    generateBtn.disabled = busy;
    spinner.hidden = !busy;
    btnLabel.textContent = busy ? 'Creating your images…' : '✦ Generate images';
  }

  function updateCount() {
    charCount.textContent = `${promptEl.value.length} / ${promptEl.maxLength}`;
  }

  /* ---------- generation (queued to respect the free rate limit) ---------- */
  async function generate() {
    if (state.busy) return;

    const prompt = buildPrompt();
    if (!promptEl.value.trim()) {
      promptEl.focus();
      promptEl.reportValidity();
      return;
    }

    const [width, height] = ratioEl.value.split('x').map(Number);
    const count = Number(countEl.value) || 1;
    const baseSeed = seedEl.value !== '' ? Math.max(0, Number(seedEl.value) | 0) : randomSeed();

    const myRun = ++runId;

    resultsEmpty.hidden = true;
    resultsActions.hidden = true;
    resultsGrid.hidden = false;
    resultsGrid.innerHTML = '';
    resultsGrid.classList.toggle('single', count === 1);
    const kind = ratioKind(ratioEl.value);

    const cards = [];
    for (let i = 0; i < count; i++) {
      const seed = baseSeed + i;
      const url = buildUrl(prompt, { width, height, seed });
      const card = createCard({ url, prompt, seed, width, height, kind });
      resultsGrid.appendChild(card);
      cards.push(card);
    }

    setBusy(true);

    for (let i = 0; i < cards.length; i++) {
      if (myRun !== runId) return; // a newer run replaced this one
      const card = cards[i];
      const img = $('img', card);
      const media = $('.result-media', card);
      const msg = $('.result-msg', card);

      const cardVisible = !resultsGrid.contains(card) ? false : true;

      // Wait for the next free slot when several images are requested
      let wait = state.lastRequestAt + MIN_GAP_MS - Date.now();
      if (i > 0 && wait > 0) {
        while (wait > 0) {
          if (myRun !== runId || !resultsGrid.contains(card)) return;
          msg.textContent = `Queued for a free slot… ${Math.ceil(wait / 1000)}s`;
          await sleep(Math.min(1000, wait));
          wait = state.lastRequestAt + MIN_GAP_MS - Date.now();
        }
      }
      if (myRun !== runId || !resultsGrid.contains(card)) return;

      state.lastRequestAt = Date.now();
      msg.textContent = 'Generating…';

      await new Promise((resolve) => {
        img.addEventListener('load', () => {
          if (cardVisible) {
            media.classList.remove('loading');
            msg.textContent = '';
          }
          resolve();
        }, { once: true });
        img.addEventListener('error', () => {
          media.classList.remove('loading');
          media.classList.add('error');
          msg.textContent = 'The image service did not respond. Try again in a moment.';
          card.dataset.failed = 'true';
          resolve();
        }, { once: true });
        img.src = card.dataset.url;
      });
    }

    if (myRun !== runId) return;
    setBusy(false);
    resultsActions.hidden = false;
  }

  function createCard({ url, prompt, seed, width, height, kind }) {
    const card = document.createElement('article');
    card.className = 'result-card';
    card.dataset.ratio = kind;
    card.dataset.url = url;

    const media = document.createElement('div');
    media.className = 'result-media loading';

    const msg = document.createElement('span');
    msg.className = 'result-msg';
    msg.textContent = 'Starting…';

    const img = document.createElement('img');
    img.alt = `AI generated image for prompt: ${prompt}`;
    img.width = width;
    img.height = height;
    img.loading = 'eager';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';

    media.append(msg, img);

    const tools = document.createElement('div');
    tools.className = 'result-tools';

    const dl = document.createElement('a');
    dl.className = 'btn btn-outline';
    dl.textContent = '⬇ Download';
    dl.href = url;
    dl.target = '_blank';
    dl.rel = 'noopener';
    dl.download = `pixora-${seed}.jpg`;
    dl.addEventListener('click', (e) => {
      if (card.dataset.failed === 'true') e.preventDefault();
    });

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn-ghost';
    copy.textContent = 'Copy link';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        copy.textContent = 'Copied ✓';
        setTimeout(() => (copy.textContent = 'Copy link'), 1600);
      } catch {
        copy.textContent = 'Press Ctrl+C';
        window.prompt('Copy this image link:', url);
      }
    });

    tools.append(dl, copy);
    card.append(media, tools);
    return card;
  }

  /* ---------- events ---------- */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    generate();
  });

  promptEl.addEventListener('input', updateCount);
  promptEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      generate();
    }
  });

  styleChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    $$('.chip', styleChips).forEach((c) => {
      c.classList.remove('active');
      c.setAttribute('aria-checked', 'false');
    });
    chip.classList.add('active');
    chip.setAttribute('aria-checked', 'true');
    state.style = chip.dataset.style || 'none';
  });

  ideas.addEventListener('click', (e) => {
    const btn = e.target.closest('.idea');
    if (!btn) return;
    promptEl.value = btn.textContent.trim();
    updateCount();
    promptEl.focus();
    $('#studio').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  surpriseBtn.addEventListener('click', () => {
    promptEl.value = pick(SURPRISES);
    updateCount();
    promptEl.focus();
  });

  againBtn.addEventListener('click', () => {
    if (!promptEl.value.trim()) {
      promptEl.focus();
      return;
    }
    generate();
  });

  clearBtn.addEventListener('click', () => {
    runId++;
    setBusy(false);
    resultsGrid.innerHTML = '';
    resultsGrid.hidden = true;
    resultsActions.hidden = true;
    resultsEmpty.hidden = false;
  });

  /* ---------- nav + reveal ---------- */
  const navToggle = $('#navToggle');
  const navLinks = $('.nav-links');
  navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  navLinks.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  if ('IntersectionObserver' in window) {
    const targets = $$('.section-head, .feature-card, .step, .faq details, .cta-inner');
    targets.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((el) => io.observe(el));
  }

  updateCount();
})();
