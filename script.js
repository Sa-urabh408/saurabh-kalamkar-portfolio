/* ==========================================================================
   Saurabh Kalamkar — Developer Workspace
   Navigation, Drawer Accessibility, IST Clock & Scroll-Spy (Phase 1)
   ========================================================================== */

(() => {
  'use strict';

  // 1. Dynamic copyright year
  const currentYear = new Date().getFullYear();
  document.querySelectorAll('.year').forEach((el) => {
    el.textContent = currentYear;
  });

  // 2. Nagpur IST clock aligned to the start of each minute
  const clockEl = document.getElementById('clock');
  const istFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  function updateClock() {
    if (!clockEl) return;
    const timeStr = istFormatter.format(new Date()).toUpperCase();
    clockEl.innerHTML = `<span class="clock-city">NAGPUR · </span>IST · ${timeStr}`;
  }

  function startClock() {
    updateClock();
    const now = new Date();
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    window.setTimeout(() => {
      updateClock();
      window.setInterval(updateClock, 60000);
    }, Math.max(msUntilNextMinute, 1000));
  }

  startClock();

  // 3. Accessible mobile/tablet drawer synced with CSS breakpoint (900px)
  const sidebar = document.getElementById('sidebar');
  const main = document.getElementById('main-content');
  const menuBtn = document.getElementById('menu');
  const closeBtn = document.getElementById('menu-close');
  const backdrop = document.getElementById('sidebar-backdrop');
  const drawerQuery = window.matchMedia('(max-width: 900px)');

  let isDrawerOpen = false;

  function syncSidebarMode() {
    if (!sidebar || !main || !menuBtn) return;

    if (drawerQuery.matches) {
      sidebar.setAttribute('role', 'dialog');
      sidebar.setAttribute('aria-modal', 'true');
      if (!isDrawerOpen) {
        sidebar.inert = true;
        main.inert = false;
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    } else {
      isDrawerOpen = false;
      sidebar.classList.remove('open');
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      sidebar.inert = false;
      main.inert = false;
      backdrop?.classList.remove('visible');
      document.body.classList.remove('drawer-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  }

  function openDrawer() {
    if (!drawerQuery.matches || isDrawerOpen || !sidebar || !main || !menuBtn) return;
    isDrawerOpen = true;
    sidebar.removeAttribute('inert');
    sidebar.inert = false;
    sidebar.classList.add('open');
    backdrop?.classList.add('visible');
    document.body.classList.add('drawer-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    // Force style flush so visibility: visible is active before moving focus
    void sidebar.offsetHeight;
    closeBtn?.focus({ preventScroll: true });
    main.inert = true;
  }

  function closeDrawer({ restoreFocus = true } = {}) {
    if (!isDrawerOpen || !sidebar || !main || !menuBtn) return;
    isDrawerOpen = false;
    sidebar.classList.remove('open');
    backdrop?.classList.remove('visible');
    document.body.classList.remove('drawer-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    main.inert = false;
    if (drawerQuery.matches) {
      sidebar.inert = true;
    }
    if (restoreFocus) {
      menuBtn.focus({ preventScroll: true });
    }
  }

  menuBtn?.addEventListener('click', () => {
    if (isDrawerOpen) {
      closeDrawer();
    } else {
      openDrawer();
    }
  });

  closeBtn?.addEventListener('click', () => closeDrawer());
  backdrop?.addEventListener('click', () => closeDrawer());

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isDrawerOpen) {
      closeDrawer();
    }
  });

  // Close drawer whenever any in-page anchor inside sidebar is clicked
  sidebar?.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      if (isDrawerOpen) {
        closeDrawer({ restoreFocus: false });
      }
    });
  });

  drawerQuery.addEventListener('change', syncSidebarMode);
  syncSidebarMode();

  // 4. Scroll-spy navigation + breadcrumb sync with bottom-of-page safeguard
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const sections = [...document.querySelectorAll('main section[id]')];
  const crumbEl = document.getElementById('crumb');

  function setActiveSection(id) {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    if (crumbEl) {
      const labels = { home: 'overview', certificates: 'certificates', journey: 'education' };
      crumbEl.textContent = labels[id] || id;
    }
  }

  // Immediate feedback on nav click
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetId = link.getAttribute('href')?.slice(1);
      if (targetId) {
        setActiveSection(targetId);
      }
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      if (visible.length > 0) {
        setActiveSection(visible[0].target.id);
      }
    },
    { rootMargin: '-25% 0px -45% 0px', threshold: 0 }
  );

  sections.forEach((section) => observer.observe(section));

  // Safeguard: highlight Contact when scrolled to the bottom on tall screens
  let scrollTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        const atBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
        if (atBottom && sections.length > 0) {
          setActiveSection(sections[sections.length - 1].id);
        }
        scrollTicking = false;
      });
    },
    { passive: true }
  );

  // 5. Gentle desktop cursor-follow glow (disabled on touch & reduced motion)
  const cursorGlow = document.getElementById('cursor-glow');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)');

  if (cursorGlow && finePointer.matches && motionOk.matches) {
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = null;

    function renderGlow() {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      cursorGlow.style.transform = `translate3d(${currentX - 260}px, ${currentY - 260}px, 0)`;

      if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
        rafId = window.requestAnimationFrame(renderGlow);
      } else {
        rafId = null;
      }
    }

    document.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        targetX = event.clientX;
        targetY = event.clientY;
        cursorGlow.classList.add('active');
        if (!rafId) {
          rafId = window.requestAnimationFrame(renderGlow);
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerleave', () => {
      cursorGlow.classList.remove('active');
    });
  }

  // 6. Code editor typing animation (respects reduced motion, Pause/Play & tab visibility)
  const heroTerminal = document.getElementById('hero-terminal');
  const terminalLive = document.getElementById('terminal-live');
  const terminalPos = document.getElementById('terminal-cursor-pos');
  const terminalToggle = document.getElementById('terminal-toggle');

  if (heroTerminal && terminalLive && terminalToggle) {
    const codeLines = [
      { num: '01', indent: false, tokens: [['tok-kw', 'const'], ['', ' developer = {']] },
      { num: '02', indent: true, tokens: [['tok-key', 'name:'], ['', ' '], ['tok-str', "'Saurabh Kalamkar'"], ['', ',']] },
      { num: '03', indent: true, tokens: [['tok-key', 'role:'], ['', ' '], ['tok-str', "'Aspiring Full Stack Dev'"], ['', ',']] },
      { num: '04', indent: true, tokens: [['tok-key', 'seeking:'], ['', ' '], ['tok-str', "'Full Stack Dev Intern'"], ['', ',']] },
      { num: '05', indent: true, tokens: [['tok-key', 'focus:'], ['', ' '], ['tok-str', "'Frontend · Backend · DB'"]] },
      { num: '06', indent: false, tokens: [['', '};']] },
      { num: '', indent: false, spacer: true, tokens: [] },
      { num: '07', indent: false, tokens: [['tok-kw', 'while'], ['', ' (building) {']] },
      { num: '08', indent: true, tokens: [['', 'design(); code(); ship();']] },
      { num: '09', indent: false, tokens: [['', '}']] }
    ];

    const activeCursor = document.createElement('span');
    activeCursor.className = 'cursor';
    activeCursor.setAttribute('aria-hidden', 'true');

    let timerId = null;
    let isPaused = false;
    let isRunning = false;
    let lineIdx = 0;
    let tokenIdx = 0;
    let charIdx = 0;
    let lineEl = null;
    let spanEl = null;

    function pad2(n) {
      return String(n).padStart(2, '0');
    }

    function updateStatus(lineNum, col) {
      if (terminalPos && lineNum) {
        terminalPos.textContent = `Ln ${lineNum}, Col ${pad2(col)}`;
      }
    }

    function resetLiveCode() {
      terminalLive.textContent = '';
      heroTerminal.classList.remove('output-visible');
      lineIdx = 0;
      tokenIdx = 0;
      charIdx = 0;
      lineEl = null;
      spanEl = null;
    }

    function clearTimer() {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    }

    function scheduleNext(delay) {
      clearTimer();
      if (!isRunning || isPaused || document.hidden) return;
      timerId = window.setTimeout(stepTyping, delay);
    }

    function stepTyping() {
      if (!isRunning || isPaused || document.hidden) return;

      if (lineIdx >= codeLines.length) {
        heroTerminal.classList.add('output-visible');
        updateStatus('09', 2);
        // Pause comfortably so readers can inspect the completed snippet before looping
        scheduleNext(4800);
        lineIdx = -1;
        return;
      }

      if (lineIdx === -1) {
        resetLiveCode();
        scheduleNext(380);
        return;
      }

      const lineDef = codeLines[lineIdx];

      if (lineDef.spacer) {
        const spacer = document.createElement('div');
        spacer.className = 'code-line code-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        spacer.innerHTML = '&nbsp;';
        terminalLive.appendChild(spacer);
        lineIdx += 1;
        scheduleNext(120);
        return;
      }

      if (!lineEl) {
        lineEl = document.createElement('div');
        lineEl.className = lineDef.indent ? 'code-line indent' : 'code-line';
        const ln = document.createElement('span');
        ln.className = 'ln';
        ln.setAttribute('aria-hidden', 'true');
        ln.textContent = lineDef.num;
        lineEl.appendChild(ln);
        lineEl.appendChild(activeCursor);
        terminalLive.appendChild(lineEl);
        tokenIdx = 0;
        charIdx = 0;
        spanEl = null;
      }

      const token = lineDef.tokens[tokenIdx];
      if (!token) {
        lineIdx += 1;
        lineEl = null;
        spanEl = null;
        scheduleNext(150);
        return;
      }

      const [cls, text] = token;
      if (!spanEl) {
        spanEl = document.createElement('span');
        if (cls) spanEl.className = cls;
        lineEl.insertBefore(spanEl, activeCursor);
      }

      charIdx += 1;
      spanEl.textContent = text.slice(0, charIdx);

      const totalCol = lineDef.tokens
        .slice(0, tokenIdx)
        .reduce((acc, [, t]) => acc + t.length, 0) + charIdx + 1;
      updateStatus(lineDef.num, totalCol);

      const lastChar = text[charIdx - 1];
      if (charIdx >= text.length) {
        tokenIdx += 1;
        charIdx = 0;
        spanEl = null;
      }

      let delay = 28 + Math.random() * 20;
      if (lastChar === ';' || lastChar === ',') delay = 90;
      else if (lastChar === '{' || lastChar === '}') delay = 110;
      scheduleNext(delay);
    }

    function startTyping() {
      isRunning = true;
      isPaused = false;
      heroTerminal.classList.add('is-typing');
      terminalToggle.hidden = false;
      terminalToggle.textContent = 'Pause';
      terminalToggle.setAttribute('aria-label', 'Pause code typing animation');
      resetLiveCode();
      scheduleNext(650);
    }

    function stopTyping() {
      isRunning = false;
      clearTimer();
      heroTerminal.classList.remove('is-typing', 'output-visible');
      terminalToggle.hidden = true;
      if (terminalPos) terminalPos.textContent = 'Ln 08, Col 28';
    }

    terminalToggle.addEventListener('click', () => {
      if (!isRunning) return;
      isPaused = !isPaused;
      if (isPaused) {
        clearTimer();
        // Show complete static snippet while paused so it's readable anytime
        heroTerminal.classList.remove('is-typing', 'output-visible');
        terminalToggle.textContent = 'Play';
        terminalToggle.setAttribute('aria-label', 'Play code typing animation');
      } else {
        heroTerminal.classList.add('is-typing');
        terminalToggle.textContent = 'Pause';
        terminalToggle.setAttribute('aria-label', 'Pause code typing animation');
        scheduleNext(180);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearTimer();
      } else if (isRunning && !isPaused) {
        scheduleNext(300);
      }
    });

    function syncTypingMotion() {
      if (motionOk.matches) {
        if (!isRunning) startTyping();
      } else {
        stopTyping();
      }
    }

    motionOk.addEventListener('change', syncTypingMotion);
    syncTypingMotion();
  }

  // 7. Native modal lightbox for image certificates (with closedby fallback)
  const certModal = document.getElementById('cert-modal');
  const certModalImg = document.getElementById('cert-modal-img');
  const certModalTitle = document.getElementById('cert-modal-title');
  const certModalMeta = document.getElementById('cert-modal-meta');
  const certModalOpen = document.getElementById('cert-modal-open');

  if (certModal && certModalImg && certModalTitle && certModalMeta && certModalOpen) {
    document.querySelectorAll('[data-cert-modal]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const src = trigger.getAttribute('data-cert-src') || '';
        const title = trigger.getAttribute('data-cert-title') || 'Certificate Preview';
        const org = trigger.getAttribute('data-cert-org') || '';
        const date = trigger.getAttribute('data-cert-date') || '';

        certModalTitle.textContent = title;
        certModalMeta.textContent = [org, date].filter(Boolean).join(' · ');
        certModalImg.src = src;
        certModalImg.alt = `${title}${org ? ` — ${org}` : ''}`;
        certModalOpen.href = src;

        certModal.showModal();
      });
    });

    certModal.addEventListener('close', () => {
      certModal.returnValue = '';
    });

    // Fallback light-dismiss for browsers without native <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (event) => {
        const r = certModal.getBoundingClientRect();
        return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
      };
      let pressedOutside = false;
      certModal.addEventListener('pointerdown', (event) => {
        pressedOutside = isOutside(event);
      });
      certModal.addEventListener('pointerup', (event) => {
        if (pressedOutside && isOutside(event)) {
          certModal.close();
        }
      });
    }
  }
})();
