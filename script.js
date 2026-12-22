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
      const labels = { home: 'overview', journey: 'education' };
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
})();
