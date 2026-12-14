/**
 * Chef Marcos Mena — Official Website Interaction Script
 * Minimalist Luxury Slider, 3D Flip Card Support & WhatsApp Booking
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Navigation & Header Scroll State
  const header = document.querySelector('.site-header');
  const mobileToggle = document.querySelector('.mobile-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });
  }

  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
      mobileToggle.textContent = navLinks.classList.contains('active') ? '✕' : '☰';
    });

    // Close menu when clicking link
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        mobileToggle.textContent = '☰';
      });
    });
  }

  // 2. Hero Media Slider (3-Panel Triptych on Desktop, 2-Panel on Tablet, Full-Screen 1-Up on Mobile)
  const heroTrack = document.getElementById('heroSliderTrack');
  const slides = document.querySelectorAll('.hero-slider-section .slide-item');
  const indicatorsWrap = document.getElementById('heroIndicators');
  const btnPrev = document.querySelector('.slider-prev');
  const btnNext = document.querySelector('.slider-next');

  if (heroTrack && slides.length > 0) {
    let currentPage = 0;
    let pages = [];
    let currentPerView = 0;
    let slideTimer = null;

    function getHeroPerView() {
      if (window.innerWidth <= 768) return 1;
      if (window.innerWidth <= 1024) return 2;
      return 3;
    }

    function buildPages(perView) {
      const result = [];
      const maxStart = Math.max(0, slides.length - perView);
      // Advance 1 photo/video at a time so 2 remain visible while 1 enters and 1 exits
      for (let i = 0; i <= maxStart; i += 1) {
        result.push(i);
      }
      return result;
    }

    function renderDots() {
      if (!indicatorsWrap) return;
      indicatorsWrap.innerHTML = '';
      pages.forEach((_, pIdx) => {
        const dot = document.createElement('span');
        dot.className = 'indicator-dot' + (pIdx === currentPage ? ' active' : '');
        dot.addEventListener('click', () => goToPage(pIdx));
        indicatorsWrap.appendChild(dot);
      });
    }

    function goToPage(pageIdx) {
      if (slideTimer) {
        clearTimeout(slideTimer);
        slideTimer = null;
      }

      if (pages.length === 0) return;
      currentPage = ((pageIdx % pages.length) + pages.length) % pages.length;
      const startIdx = pages[currentPage];
      const endIdx = Math.min(slides.length, startIdx + currentPerView);

      // Slide track cleanly by 1 slot at a time
      const shiftPercent = (startIdx * 100) / currentPerView;
      heroTrack.style.transform = `translateX(-${shiftPercent}%)`;

      // Update indicator dots
      if (indicatorsWrap) {
        indicatorsWrap.querySelectorAll('.indicator-dot').forEach((d, idx) => {
          d.classList.toggle('active', idx === currentPage);
        });
      }

      // Manage video playback for visible vs off-screen slides
      let visibleVideos = [];
      slides.forEach((s, idx) => {
        const vid = s.querySelector('video');
        if (!vid) return;
        if (idx >= startIdx && idx < endIdx) {
          visibleVideos.push(vid);
        } else {
          vid.pause();
          vid.onended = null;
        }
      });

      if (visibleVideos.length > 0) {
        visibleVideos.forEach(vid => {
          vid.muted = true;
          vid.loop = currentPerView > 1;
          vid.onended = null;
          // Only restart from 0 if the video wasn't already playing (smooth 1-by-1 glide)
          if (vid.paused) {
            vid.currentTime = 0;
            const p = vid.play();
            if (p !== undefined) {
              p.catch(() => {
                vid.muted = true;
                vid.play().catch(() => {});
              });
            }
          }
        });

        if (currentPerView === 1) {
          // Single-slide mobile view: advance when the active video finishes
          const activeVid = visibleVideos[0];
          activeVid.onended = () => goToPage(currentPage + 1);
          const maxTime = (activeVid.duration && !isNaN(activeVid.duration) && activeVid.duration > 0)
            ? (activeVid.duration + 1) * 1000
            : 12000;
          slideTimer = setTimeout(() => goToPage(currentPage + 1), maxTime);
        } else {
          // Multi-panel triptych view: hold slightly longer on opening dual-video view, then glide 1-by-1
          const videoDelay = startIdx === 0 ? 9000 : 5500;
          slideTimer = setTimeout(() => goToPage(currentPage + 1), videoDelay);
        }
      } else {
        const duration = currentPerView > 1 ? 4200 : 4500;
        slideTimer = setTimeout(() => goToPage(currentPage + 1), duration);
      }
    }

    function syncHeroLayout() {
      const newPerView = getHeroPerView();
      if (newPerView !== currentPerView) {
        const currentStart = pages[currentPage] || 0;
        currentPerView = newPerView;
        pages = buildPages(currentPerView);
        // Find closest page containing currentStart
        let bestPage = 0;
        for (let i = 0; i < pages.length; i++) {
          if (pages[i] <= currentStart) bestPage = i;
        }
        currentPage = bestPage;
        renderDots();
        goToPage(currentPage);
      }
    }

    if (btnNext) btnNext.addEventListener('click', () => goToPage(currentPage + 1));
    if (btnPrev) btnPrev.addEventListener('click', () => goToPage(currentPage - 1));

    // Touch swipe support on mobile
    let touchStartX = 0;
    heroTrack.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    heroTrack.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(dx) > 45) {
        if (dx < 0) goToPage(currentPage + 1);
        else goToPage(currentPage - 1);
      }
    }, { passive: true });

    window.addEventListener('resize', syncHeroLayout);
    syncHeroLayout();
  }

  // 3. Touch support for 3D Card Flip
  const cardWrappers = document.querySelectorAll('.service-card-wrapper');
  cardWrappers.forEach(card => {
    card.addEventListener('click', (e) => {
      // Don't toggle if clicking the direct "MORE +" button
      if (e.target.closest('.btn-card-more')) return;
      card.classList.toggle('flipped');
    });
  });

  // 4. FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    if (question) {
      question.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        // Close siblings
        faqItems.forEach(i => i.classList.remove('active'));
        if (!isActive) {
          item.classList.add('active');
        }
      });
    }
  });

  // 5. Back to top button
  const backToTopBtn = document.querySelector('.back-to-top-btn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 5b. Auto-sliding Carousels (TripAdvisor Reviews + Gallery Teaser)
  function initAutoCarousel(carouselEl, cardSelector, intervalMs) {
    if (!carouselEl) return;
    const track = carouselEl.querySelector('.reviews-track');
    const cards = carouselEl.querySelectorAll(cardSelector);
    const prevBtn = carouselEl.querySelector('.reviews-prev');
    const nextBtn = carouselEl.querySelector('.reviews-next');
    let idx = 0;
    let timer = null;

    function getVisibleCount() {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 1024) return 2;
      return 3;
    }

    function updatePosition() {
      if (!track || cards.length === 0) return;
      const visible = getVisibleCount();
      const maxIdx = Math.max(0, cards.length - visible);
      if (idx > maxIdx) idx = 0;
      if (idx < 0) idx = maxIdx;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const step = cards[0].getBoundingClientRect().width + gap;
      track.style.transform = `translateX(-${idx * step}px)`;
    }

    function nextCard() {
      const visible = getVisibleCount();
      const maxIdx = Math.max(0, cards.length - visible);
      idx = idx >= maxIdx ? 0 : idx + 1;
      updatePosition();
    }

    function prevCard() {
      const visible = getVisibleCount();
      const maxIdx = Math.max(0, cards.length - visible);
      idx = idx <= 0 ? maxIdx : idx - 1;
      updatePosition();
    }

    function startAuto() {
      stopAuto();
      timer = setInterval(nextCard, intervalMs);
    }

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    if (nextBtn) nextBtn.addEventListener('click', () => { nextCard(); startAuto(); });
    if (prevBtn) prevBtn.addEventListener('click', () => { prevCard(); startAuto(); });

    carouselEl.addEventListener('mouseenter', stopAuto);
    carouselEl.addEventListener('mouseleave', startAuto);
    carouselEl.addEventListener('touchstart', stopAuto, { passive: true });
    carouselEl.addEventListener('touchend', startAuto, { passive: true });
    window.addEventListener('resize', updatePosition);

    updatePosition();
    startAuto();
  }

  initAutoCarousel(document.getElementById('reviewsCarousel'), '.review-card', 4500);
  initAutoCarousel(document.getElementById('galleryTeaserCarousel'), '.gallery-teaser-card', 4200);

  // 6. Reservation Form to WhatsApp serializer + Calendar Date Bounds
  const reserveForm = document.getElementById('reservationForm');
  const startDateInput = document.getElementById('serviceStartDate');
  const endDateInput = document.getElementById('serviceEndDate');

  if (startDateInput) {
    const todayIso = new Date().toISOString().split('T')[0];
    startDateInput.min = todayIso;
    if (endDateInput) endDateInput.min = todayIso;
    startDateInput.addEventListener('change', () => {
      if (endDateInput) {
        endDateInput.min = startDateInput.value || todayIso;
        if (endDateInput.value && endDateInput.value < startDateInput.value) {
          endDateInput.value = startDateInput.value;
        }
      }
    });
  }

  if (reserveForm) {
    reserveForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('clientName')?.value.trim();
      const email = document.getElementById('clientEmail')?.value.trim();
      const villa = document.getElementById('villaLocation')?.value.trim();
      const startDate = startDateInput?.value.trim() || '';
      const endDate = endDateInput?.value.trim() || '';
      const dates = endDate && endDate !== startDate ? `${startDate} → ${endDate}` : startDate;
      const adults = document.getElementById('adultsCount')?.value.trim() || '0';
      const children = document.getElementById('childrenCount')?.value.trim() || '0';
      const dietary = document.getElementById('dietaryNotes')?.value.trim() || 'None reported';
      const comments = document.getElementById('specialRequests')?.value.trim() || 'None';

      // Gather checked services
      const serviceCheckboxes = document.querySelectorAll('input[name="services"]:checked');
      const selectedServices = Array.from(serviceCheckboxes).map(cb => cb.value);
      const servicesText = selectedServices.length > 0 ? selectedServices.join(', ') : 'Custom Dining Experience';

      if (!name || !villa || !dates) {
        const lang = localStorage.getItem('chef_marcos_lang') || 'en';
        alert(lang === 'es'
          ? 'Por favor completa los campos obligatorios (Nombre, Ubicación de la Villa y Fecha de Inicio).'
          : 'Please fill in the required fields (Name, Villa Location, and Start Date).');
        return;
      }

      const lang = localStorage.getItem('chef_marcos_lang') || 'en';

      // Build structured WhatsApp message
      const message = lang === 'es'
        ? `🌟 *NUEVA SOLICITUD DE RESERVA — CHEF PRIVADO* 🌟

👤 *Cliente:* ${name}
📧 *Correo:* ${email || 'No proporcionado'}
🏡 *Villa / Ubicación:* ${villa}
📅 *Fecha(s) del Servicio:* ${dates}
🍽️ *Servicio Solicitado:* ${servicesText}
👥 *Número de Huéspedes:* ${adults} Adultos, ${children} Niños
🥗 *Restricciones Dietéticas / Alergias:* ${dietary === 'None reported' ? 'Ninguna reportada' : dietary}
📝 *Solicitudes Especiales / Notas:* ${comments === 'None' ? 'Ninguna' : comments}

✨ _Enviado desde el Sitio Web Oficial de Chef Marcos Mena_`
        : `🌟 *NEW PRIVATE CHEF RESERVATION INQUIRY* 🌟

👤 *Client:* ${name}
📧 *Email:* ${email || 'Not provided'}
🏡 *Villa / Location:* ${villa}
📅 *Service Date(s):* ${dates}
🍽️ *Service Requested:* ${servicesText}
👥 *Number of Guests:* ${adults} Adults, ${children} Children
🥗 *Dietary Restrictions / Allergies:* ${dietary}
📝 *Special Requests / Notes:* ${comments}

✨ _Sent via Chef Marcos Mena Official Website_`;

      const chefWhatsApp = '50660811676';
      const encodedMsg = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${chefWhatsApp}?text=${encodedMsg}`;

      // Open WhatsApp in new window/tab
      window.open(whatsappUrl, '_blank');
    });
  }

  // 7. Bilingual Language Switcher (EN / ES)
  const ES_TRANSLATIONS = {
    // Shared Header & Footer
    'brand.subtitle': 'Chef Privado Ejecutivo · Costa Rica',
    'nav.home': 'Inicio',
    'nav.services': 'Servicios',
    'nav.menu': 'Menú',
    'nav.gallery': 'Galería',
    'nav.aboutChef': 'Sobre el Chef',
    'nav.about': 'Nosotros',
    'nav.faq': 'Preguntas',
    'nav.reserve': 'RESERVAR',
    'footer.desc': 'Servicios exclusivos de chef privado para villas de lujo, yates y residencias privadas en Manuel Antonio, Quepos y Dominical.',
    'footer.navTitle': 'Navegación',
    'footer.gastronomicMenu': 'Menú Gastronómico',
    'footer.aboutChefMarcos': 'Sobre Chef Marcos',
    'footer.makeReservation': 'Hacer una Reserva',
    'footer.servicesTitle': 'Servicios',
    'footer.breakfastLunch': 'Desayuno y Almuerzo',
    'footer.sunsetDinner': 'Cena al Atardecer',
    'footer.fullDay': 'Servicio de Día Completo',
    'footer.events': 'Eventos y Celebraciones',
    'footer.bartender': 'Bartender y Mixología',
    'footer.grocery': 'Abastecimiento de Villa',
    'footer.connectTitle': 'Contacto Directo',
    'footer.copyright': '© 2026 Chef Marcos Mena Viales. Todos los derechos reservados. Experiencia Gastronómica en Villas de Lujo.',
    'footer.top': 'ARRIBA ↑',

    // Page Titles
    'title.home': 'Chef Marcos Mena — Experiencia de Chef Privado | Manuel Antonio y Quepos',
    'title.reserve': 'Reserva tu Experiencia Privada — Chef Marcos Mena',
    'title.breakfast': 'Desayuno y Almuerzo en Villa — Chef Marcos Mena | Manuel Antonio',
    'title.dinner': 'Cena Gourmet al Atardecer — Chef Marcos Mena | Manuel Antonio',
    'title.fullday': 'Servicio de Chef Día Completo — Chef Marcos Mena | Manuel Antonio',
    'title.events': 'Eventos y Celebraciones en Villa — Chef Marcos Mena | Manuel Antonio',
    'title.bartender': 'Bartender y Mixología en Villa — Chef Marcos Mena | Manuel Antonio',
    'title.grocery': 'Compras y Abastecimiento de Villa — Chef Marcos Mena | Manuel Antonio',
    'title.gallery': 'Fototeca: Nuestros Queridos Clientes y Platillos — Chef Marcos Mena',

    // Home — Hero & Welcome
    'hero.title': 'Servicios Exclusivos de Chef Privado',
    'welcome.subtitle': 'Experiencia Gastronómica',
    'welcome.lead': 'Bienvenido a nuestra experiencia de cocina privada. Es un placer crear un viaje culinario inolvidable diseñado a la medida de tu villa en Costa Rica.',

    // Home — Photobanner Captions
    'banner.lobster': 'Colas de Langosta Jumbo',
    'banner.crispyFish': 'Pescado Crocante y Yuca',
    'banner.salad': 'Ensalada Tropical de Villa',
    'banner.filet': 'Filet Mignon y Cortes',
    'banner.taco': 'Fiesta de Tacos en Villa',
    'banner.flambe': 'Show de Bananos Flameados',
    'banner.breakfast': 'Desayuno Gourmet en Villa',
    'banner.snapper': 'Pargo Rojo y Camarones',
    'banner.surfTurf': 'Plato Surf & Turf',
    'banner.ceviche': 'Ceviche del Pacífico y Palmito',
    'banner.shrimp': 'Camarones Jumbo al Ajillo',
    'banner.sunset': 'Cócteles al Atardecer',

    // Home — Services Section
    'services.subtitle': 'Experiencia Gastronómica',
    'services.title': 'NUESTROS SERVICIOS',
    'services.lead': 'Descubre nuestras experiencias culinarias personalizadas para tu villa o evento privado. Pasa el cursor o toca cada tarjeta para ver más.',
    'card.hint': 'Toca o pasa el cursor para ver más →',
    'card.more': 'VER MÁS +',

    'card.breakfast.title': 'Desayuno y Almuerzo',
    'card.breakfast.subtitle': 'Mañanas y Mediodías de Lujo',
    'card.breakfast.desc': 'Café de altura, frutas tropicales, Gallo Pinto y ceviche junto a la piscina.',

    'card.dinner.title': 'Alta Cocina / Cenas',
    'card.dinner.backTitle': 'Cenas al Atardecer',
    'card.dinner.subtitle': 'Elegancia en Varios Tiempos',
    'card.dinner.desc': 'Pesca fresca del día, langosta a la parrilla, cortes prime y flambé en vivo.',

    'card.fullday.title': 'Servicio Día Completo',
    'card.fullday.subtitle': 'Desayuno, Almuerzo y Cena',
    'card.fullday.desc': 'Las tres comidas del día en tu villa, desde el amanecer hasta el atardecer.',

    'card.events.title': 'Eventos y Celebraciones',
    'card.events.subtitle': 'Fiestas, Cumpleaños y Bodas',
    'card.events.desc': 'Fiestas de tacos, barras de sushi, pizzas al horno y banquetes en villa.',

    'card.bartender.title': 'Bartender y Mixología',
    'card.bartender.subtitle': 'Cultura de Coctelería',
    'card.bartender.desc': 'Cócteles tropicales artesanales, mocktails frescos y maridaje de vinos.',

    'card.grocery.title': 'Compras y Abastecimiento',
    'card.grocery.subtitle': 'Llegada Sin Estrés',
    'card.grocery.desc': 'Llega a tu villa con frutas locales, bebidas frías y bocadillos listos.',

    // Home — Menu Showcase
    'menu.text': 'Explora nuestro variado menú, que ofrece una experiencia gastronómica de clase mundial para cada ocasión.',
    'menu.btn': 'MENÚ',

    // Home — About Chef
    'about.expText': 'Años como Chef Ejecutivo',
    'about.subtitle': 'El Chef Privado',
    'about.lead': 'Comencé a trabajar en Alimentos y Bebidas a los catorce años. Mi madre obtuvo un permiso especial para mí por ser menor de edad, y empecé en un hotel reconocido como lavaplatos y encargado de limpieza, pasando por todas las áreas de la cocina.',
    'about.p1': 'Mi carrera en esta área no ha sido fácil, pero poco a poco fui aprendiendo el arte culinario. Afortunadamente tuve un gran maestro: el Chef francés Sr. Guy Bohec, de quien aprendí las técnicas y la belleza de esta profesión mientras trabajé junto a él durante 10 años continuos en un prestigioso hotel de Manuel Antonio. Tras esa gran experiencia, tomé la decisión de dedicarme a ser Chef Privado.',
    'about.p2': 'Durante todo este tiempo he mejorado constantemente y aprendido cosas nuevas, logrando excelentes recomendaciones y experiencias con todo tipo de clientes que me han dado la oportunidad de compartir mi conocimiento. Mi mayor alegría y satisfacción es hacer felices a mis huéspedes con todo lo que preparo: amo lo que hago y cocinar es mi pasión. En esta página puedes ver parte de mi trabajo. Será un placer servirte y no te arrepentirás de elegirme como tu Chef en tu próxima visita a Costa Rica 🇨🇷. ¡Disfruta!',
    'about.signature': 'Pura Vida y Bendiciones,<strong>Marcos Mena Viales</strong>Chef Privado · Quepos – Manuel Antonio, Costa Rica',
    'about.btnReserve': 'RESERVAR CON CHEF MARCOS',
    'about.btnFb': 'SEGUIR EN FACEBOOK',

    // Home — Client Reviews (TripAdvisor)
    'reviews.excellent': 'Excelente',
    'reviews.basedOn': 'Basado en <strong>100 reseñas</strong>',
    'reviews.readMore': 'Leer más',
    'reviews.galleryCta': 'VER FOTOTECA (PLATILLOS Y CLIENTES FELICES)',
    'reviews.r1.title': '¡El Chef está aquí!',
    'reviews.r1.body': '¡Marcos nos preparó los desayunos y almuerzos más deliciosos! Nos gustaron tanto sus comidas que cancelamos nuestras reservas en restaurantes solo para comer otro platillo suyo. ¡No podríamos recomendarlo más!',
    'reviews.r2.title': '¡¡Contrátalo!!',
    'reviews.r2.body': 'Mi esposo y yo contratamos un chef privado para cerrar nuestras vacaciones en Costa Rica y Marcos no decepcionó. Fue una forma increíble de cerrar el viaje con una cena privada deliciosa. ¡Definitivamente recomendado!',
    'reviews.r3.title': '¡Comida fabulosa!',
    'reviews.r3.body': 'Mi familia y yo regresamos de Tulemar donde tuvimos el privilegio de que el Chef Marcos nos preparara desayunos, almuerzos y cenas. Sus comidas estuvieron entre las mejores de todas nuestras vacaciones.',
    'reviews.r4.title': 'Cocinero maravilloso y gran experiencia',
    'reviews.r4.body': 'El Chef Marcos y su equipo fueron excelentes, puntuales, grandes cocineros y muy amenos. Nuestra cena de Acción de Gracias fue de las mejores en años. Quiero que sea mi chef personal cada vez que visite Costa Rica.',
    'reviews.r5.title': 'Muchas gracias',
    'reviews.r5.body': 'Marcos es una gran persona. Llega puntual y prepara exactamente el menú solicitado. Nos hizo desayuno cada mañana y una cena de mariscos y carne. Trabaja junto a su hermana con verdadera pasión por la cocina.',
    'reviews.r6.title': 'Desayuno estilo familiar',
    'reviews.r6.body': '¡El Chef Marcos le preparó a nuestra familia un gran desayuno! Las tostadas francesas estaban deliciosas, igual que la fruta fresca, los huevos y el desayuno típico costarricense.',
    'reviews.r7.title': 'Excelente chef privado',
    'reviews.r7.body': 'Marcos fue nuestro chef en una casa privada de vacaciones. Él y su equipo prepararon desayuno y cena cada día para 21 personas. La comida fue excelente: fresca, sabrosa y abundante. ¡Muy atento!',
    'reviews.r8.title': '¡Comidas encantadoras!',
    'reviews.r8.body': '¡Las comidas fueron increíbles! Marcos y su equipo son muy amables. Incluso lavaron los platos y dejaron toda la cocina impecable al terminar. ¡Súper recomendado!',
    'reviews.r9.title': '¡¡Chef increíble!!',
    'reviews.r9.body': 'Marcos fue nuestro chef durante nuestra estadía en Villa Belleza Verde en Tulemar. Unas vacaciones increíbles y Marcos fue lo mejor del viaje. ¡Desayunos deliciosos cada mañana y dos cenas espectaculares!',

    // Gallery Page & Home Teaser
    'gallery.subtitle': 'Fototeca Oficial',
    'gallery.title': 'NUESTROS QUERIDOS CLIENTES Y PLATILLOS',
    'gallery.lead': 'Explora nuestras creaciones culinarias reales en Manuel Antonio y Quepos, y descubre los momentos compartidos con familias y huéspedes de todo el mundo.',
    'gallery.tabDishes': 'Nuestros Platillos',
    'gallery.tabGuests': 'Nuestros Queridos Clientes',
    'gallery.teaserHeading': 'Nuestros Queridos Clientes y Platillos',
    'gallery.teaserTitle': 'Momentos con Nuestros Queridos Clientes y Platillos',
    'gallery.teaserSub': 'Momentos en Manuel Antonio',
    'gallery.teaserAction': 'Ver Galería Completa →',
    'gallery.teaserMore': 'Ver Todas',

    // Home — FAQ
    'faq.subtitle': 'Consultas Frecuentes',
    'faq.title': 'PREGUNTAS FRECUENTES',
    'faq.q1': '¿Cómo funciona el servicio de chef privado en nuestra villa?',
    'faq.a1': 'El Chef Marcos y su equipo llegan a tu villa de 1.5 a 2 horas antes de la hora acordada con todos los ingredientes frescos, condimentos y utensilios especiales. Preparamos los platillos en la cocina de tu villa, montamos la mesa, servimos cada tiempo y dejamos toda la cocina, estufa y encimeras impecables.',
    'faq.q2': '¿Cómo se manejan los ingredientes y las compras del súper?',
    'faq.a2': '¡Nos encargamos del 100% de las compras! Seleccionamos a mano el pescado más fresco de Marina Pez Vela, carnes de primera calidad y productos orgánicos de mercados locales el mismo día del servicio. No tienes que preocuparte por nada.',
    'faq.q3': '¿Pueden adaptar el menú a alergias severas o preferencias dietéticas?',
    'faq.a3': 'Por supuesto. Habitualmente adaptamos menús sin gluten, celíacos, sin lácteos, vegetarianos, veganos, alergias a mariscos o nueces y solicitudes estilo kosher. Solo indícanos tus requerimientos al completar la solicitud de reserva.',
    'faq.q4': '¿Tienen platillos especiales para niños?',
    'faq.a4': '¡Sí! Nuestro menú de 15 páginas cuenta con una sección dedicada para niños que incluye deditos de pollo crocantes caseros, mini hamburguesas artesanales, mac & cheese, pizzas caseras y brochetas de frutas frescas.',
    'faq.q5': '¿Cómo aseguro las fechas de mi reserva?',
    'faq.a5': 'Simplemente haz clic en el botón <strong>RESERVAR</strong> para enviar tus datos. Tu consulta se abrirá directamente en WhatsApp con el Chef Marcos Mena para confirmar disponibilidad, afinar tus preferencias de menú y enviarte tu cotización personalizada.',

    // Reserve Page
    'reserve.subtitle': 'Reserva de Chef Privado',
    'reserve.title': 'Reserva tu Experiencia',
    'reserve.lead': 'Completa los detalles a continuación para consultar disponibilidad en tu villa privada en Manuel Antonio, Quepos o el Pacífico Central de Costa Rica. El Chef Marcos revisará tu solicitud y se pondrá en contacto contigo por WhatsApp.',
    'reserve.name': 'Nombre Completo',
    'reserve.namePh': 'ej. Carlos Rodríguez',
    'reserve.phone': 'Teléfono / WhatsApp',
    'reserve.phonePh': '+506 8888-0000',
    'reserve.email': 'Correo Electrónico',
    'reserve.emailPh': 'carlos@ejemplo.com',
    'reserve.villa': 'Villa / Lugar de Hospedaje',
    'reserve.villaPh': 'ej. Villa Punto de Vista, Manuel Antonio',
    'reserve.dates': 'Fecha(s) Deseada(s) del Servicio',
    'reserve.datesPh': 'ej. 15 - 18 Nov, 2026 o fecha única',
    'reserve.startDate': 'Fecha de Inicio',
    'reserve.endDate': 'Fecha de Fin (Opcional)',
    'reserve.guests': 'Número de Huéspedes',
    'reserve.adults': 'Adultos',
    'reserve.children': 'Niños',
    'reserve.adultsPh': 'Adultos',
    'reserve.childrenPh': 'Niños',
    'reserve.servicesLabel': 'Servicios Deseados',
    'reserve.srvBreakfast': 'Desayuno y Almuerzo',
    'reserve.srvDinner': 'Cena al Atardecer / Alta Cocina',
    'reserve.srvFullDay': 'Servicio de Chef Día Completo',
    'reserve.srvEvents': 'Evento / Boda / Fiesta',
    'reserve.srvBartender': 'Bartender y Mixología',
    'reserve.srvGrocery': 'Compras y Abastecimiento de Villa',
    'reserve.dietary': 'Restricciones Dietéticas, Alergias o Preferencias',
    'reserve.dietaryPh': 'ej. 1 persona sin gluten, 1 alergia a mariscos, nos encantan las salsas picantes',
    'reserve.requests': 'Solicitudes Especiales, Celebraciones o Detalles',
    'reserve.requestsPh': 'Cuéntale al Chef Marcos sobre tu grupo, cumpleaños o aniversarios, platillos favoritos o detalles de la cocina...',
    'reserve.submit': 'ENVIAR RESERVA POR WHATSAPP',
    'reserve.note': '🔒 Conexión directa y personal con el Chef Marcos Mena. Sin cargos automáticos ni comisiones de reserva. Respondemos en pocas horas.',

    // Shared Service Subpage strings
    'srv.category': 'Experiencia Gastronómica en Villa',
    'srv.reserveThis': 'RESERVAR ESTE SERVICIO',
    'srv.exploreMenu': 'EXPLORAR MENÚ COMPLETO',

    // Reference Pricing Card
    'pricing.header': 'Tarifas de Referencia del Servicio',
    'pricing.breakfastOnly': 'Solo Desayuno',
    'pricing.lunchOnly': 'Solo Almuerzo',
    'pricing.dinnerOnly': 'Solo Cena',
    'pricing.fullDay': 'Servicio Día Completo (Desayuno, Almuerzo y Cena)',
    'pricing.eventsBase': 'Servicio de Chef para Eventos / Celebraciones',
    'pricing.bartenderBase': 'Servicio Privado de Bartender y Mixología',
    'pricing.groceryBase': 'Coordinación y Compras de Abastecimiento',
    'pricing.from125': 'Desde $125',
    'pricing.from135': 'Desde $135',
    'pricing.customQuote': 'Cotización Personalizada',
    'pricing.disclaimer': '* Los precios mostrados son tarifas de referencia del servicio y pueden variar según la cantidad de huéspedes, el menú seleccionado, ingredientes especiales, ubicación de la villa y requerimientos del evento. El costo de los alimentos/compras se cotiza aparte o al confirmar el menú.',

    // Service: Full Day
    'srv.fd.title': 'Servicio de Chef Día Completo',
    'srv.fd.heroDesc': 'Disfruta libertad total en tus vacaciones desde el amanecer hasta la noche. El Chef Marcos Mena se encarga de tu desayuno, almuerzo junto a la piscina y cena gourmet al atardecer en una experiencia completa.',
    'srv.fd.heroCta': 'RESERVAR SERVICIO DÍA COMPLETO',
    'srv.fd.sub': 'De Sol a Sol en tu Villa',
    'srv.fd.h2': 'Tu Chef Privado Dedicado Todo el Día',
    'srv.fd.lead': '¿Por qué preocuparte por cocinar en vacaciones? Nuestro Servicio de Día Completo lleva la gastronomía de hotel cinco estrellas directamente a tu villa, cubriendo las tres comidas diarias con menús a la medida.',
    'srv.fd.p1': 'Comienza la mañana con café costarricense recién chorreado, frutas tropicales frescas y Gallo Pinto o panqueques gourmet. Al mediodía disfruta ceviche fresco del Pacífico, brochetas a la parrilla, tacos o ensaladas junto a la piscina. Al caer el atardecer en Manuel Antonio, disfruta una cena de varios tiempos con pesca del día, cortes prime y postres flameados en vivo.',
    'srv.fd.p2': 'Nos encargamos del 100% de las compras, coordinación diaria del menú, montaje de mesa, servicio y limpieza impecable de la cocina después de cada comida, para que solo te dediques a disfrutar Costa Rica.',
    'srv.fd.f1t': 'Las 3 Comidas Incluidas (Desayuno, Almuerzo y Cena)',
    'srv.fd.f1d': 'Coordinación impecable desde el café de la mañana hasta el postre nocturno, adaptada a tu horario.',
    'srv.fd.f2t': 'Mejor Tarifa que Reservas Individuales',
    'srv.fd.f2d': 'Combina los tres servicios del día con una tarifa preferencial de día completo y atención prioritaria.',
    'srv.fd.f3t': 'Compras, Servicio y Limpieza Completa',
    'srv.fd.f3d': 'Selección diaria en Marina Pez Vela y mercados locales, servicio completo a la mesa y cocina impecable.',
    'srv.fd.cta': 'RESERVAR DÍA COMPLETO',

    // Service: Breakfast & Lunch
    'srv.bl.title': 'Desayuno y Almuerzo',
    'srv.bl.heroDesc': 'Despierta en el paraíso con el aroma del café costarricense de altura, frutas tropicales frescas y almuerzos relajados junto a la piscina preparados en tu villa.',
    'srv.bl.sub': 'Mañanas y Mediodías de Lujo',
    'srv.bl.h2': 'Un Comienzo de Lujo para Cada Día en Costa Rica',
    'srv.bl.lead': 'Cada mañana de vacaciones debería ser completamente libre de estrés. Deja que el Chef Marcos Mena se encargue de las compras, la preparación y la mesa mientras te relajas junto a la piscina.',
    'srv.bl.p1': 'Ya sea que prefieras la auténtica tradición costarricense con <em>Gallo Pinto</em>, plátanos maduros, huevos de campo y queso Turrialba artesanal, o un banquete estilo americano con tostadas francesas de brioche dorado, panqueques esponjosos y tocino ahumado crujiente, adaptamos cada menú al ritmo de tu familia.',
    'srv.bl.p2': 'Para el almuerzo, disfruta de una cocina ligera y soleada: ceviche fresco del Pacífico marinado en limón, brochetas de mariscos a la parrilla, panes planos artesanales, guacamole casero y ensaladas orgánicas frescas servidas junto a la piscina.',
    'srv.bl.f1t': 'Menús Matutinos 100% Personalizados',
    'srv.bl.f1d': 'Adaptados para opciones vegetarianas, sin gluten, veganas, keto y favoritos para niños.',
    'srv.bl.f2t': 'Ingredientes Frescos de la Granja a la Mesa',
    'srv.bl.f2d': 'Frutas tropicales orgánicas (papaya, mango, maracuyá), huevos frescos y panes artesanales.',
    'srv.bl.f3t': 'Montaje y Limpieza Total de Cocina',
    'srv.bl.f3d': 'Llegamos con ingredientes frescos, servimos a tu grupo y dejamos la cocina impecable.',
    'srv.bl.cta': 'RESERVAR TUS FECHAS',

    // Service: Dinner
    'srv.dn.title': 'Cenas al Atardecer',
    'srv.dn.heroDesc': 'Sumérgete en un viaje culinario de varios tiempos con calidad de restaurante, enmarcado por el legendario atardecer del Pacífico y servido con calidez en tu propia villa.',
    'srv.dn.sub': 'Elegancia en Varios Tiempos',
    'srv.dn.h2': 'Un Viaje Gastronómico Inolvidable',
    'srv.dn.lead': 'Cuando el sol costarricense cae sobre el horizonte del Pacífico, el Chef Marcos Mena transforma la terraza de tu villa en un restaurante privado de primer nivel.',
    'srv.dn.p1': 'Nuestras cenas celebran la riqueza marina de Quepos y Marina Pez Vela. Saborea tartar de atún aleta amarilla con espuma de aguacate, pargo rojo entero crocante, colas de langosta jumbo a la mantequilla de ajo y cortes Angus prime a la parrilla.',
    'srv.dn.p2': 'Para cerrar con broche de oro, disfruta del espectáculo en vivo con los postres flameados del Chef Marcos, como Crêpe Suzette con licor cítrico caramelizado o brownies tibios con helado artesanal de vainilla.',
    'srv.dn.f1t': 'Menús Degustación de 3 a 5 Tiempos',
    'srv.dn.f1d': 'Entradas, sopa o ensalada, platos fuertes de autor, acompañamientos y postres artesanales.',
    'srv.dn.f2t': 'Pesca del Día de Marina Pez Vela',
    'srv.dn.f2d': 'Dorado, atún aleta amarilla, pargo rojo y mariscos jumbo frescos de pesca responsable.',
    'srv.dn.f3t': 'Servicio Completo de Guante Blanco',
    'srv.dn.f3d': 'Montaje de mesa, presentación impecable, ritmo perfecto entre tiempos y limpieza total.',
    'srv.dn.cta': 'RESERVAR FECHA DE CENA',

    // Service: Events
    'srv.ev.title': 'Eventos y Celebraciones',
    'srv.ev.heroDesc': 'Desde bodas íntimas en la selva y aniversarios especiales hasta fiestas de cumpleaños junto a la piscina, convertimos tus momentos en recuerdos culinarios inolvidables.',
    'srv.ev.heroCta': 'PLANEAR TU CELEBRACIÓN',
    'srv.ev.sub': 'Celebraciones y Reuniones Privadas',
    'srv.ev.h2': 'Creado para los Momentos Más Especiales',
    'srv.ev.lead': 'Alquilar una villa de lujo en Costa Rica es sinónimo de celebrar la vida juntos. El Chef Marcos Mena coordina experiencias gastronómicas impecables para grupos de 6 hasta más de 50 personas.',
    'srv.ev.p1': 'Elige entre estaciones culinarias interactivas en vivo que encantan a invitados de todas las edades:',
    'srv.ev.li1': '<strong>Fiesta Gourmet de Tacos Costarricenses:</strong> Tortillas de maíz hechas a mano, carne desmechada de cocción lenta, carnitas de cerdo cítricas, pico de gallo fresco, guacamole y salsas tatemadas artesanales.',
    'srv.ev.li2': '<strong>Estación de Pizza y Pasta Artesanal:</strong> Masa estirada a mano, salsa de tomate San Marzano, mozzarella fresca e ingredientes gourmet recién horneados.',
    'srv.ev.li3': '<strong>Barra de Sushi del Pacífico y Fusión Asiática:</strong> Rollos de atún fresco, salmón picante crocante, cangrejo California y nigiris preparados al momento.',
    'srv.ev.li4': '<strong>Banquete BBQ y Mariscos al Aire Libre:</strong> Colas de langosta jumbo, chorizo argentino, cortes de res y vegetales tropicales asados a las brasas.',
    'srv.ev.f1t': 'Formatos de Servicio Flexibles',
    'srv.ev.f1d': 'Banquetes emplatados de varios tiempos, servicio estilo familiar o estaciones buffet interactivas.',
    'srv.ev.f2t': 'Pasteles y Postres Personalizados',
    'srv.ev.f2d': 'Pasteles de cumpleaños, dulces de aniversario y mesas de postres hechos a pedido.',
    'srv.ev.f3t': 'Personal Dedicado y Limpieza Total',
    'srv.ev.f3d': 'Sous chefs, meseros y bartenders según el tamaño de tu grupo para una ejecución perfecta.',
    'srv.ev.cta': 'RESERVAR FECHA DEL EVENTO',

    // Service: Bartender
    'srv.bt.title': 'Bartender y Mixología',
    'srv.bt.heroDesc': 'Eleva tus tardes y noches en la villa con bartenders profesionales dedicados a crear cócteles tropicales con frutas recién exprimidas y bebidas refrescantes junto a la piscina.',
    'srv.bt.heroCta': 'RESERVAR BARTENDER',
    'srv.bt.sub': 'Cócteles Artesanales y Vinos',
    'srv.bt.h2': 'Coctelería Tropical Junto a la Piscina',
    'srv.bt.lead': 'Nada se compara con disfrutar un cóctel tropical bien frío hecho a mano mientras observas tucanes y monos en la selva desde la terraza de tu villa.',
    'srv.bt.p1': 'Nuestros mixólogos llevan la cultura de bar de alta gama directamente a tu barra. Seleccionamos frutas orgánicas locales, jugo de caña recién prensado, menta fresca, maracuyá local, infusiones de jengibre y licores premium para diseñar una carta de cócteles personalizada.',
    'srv.bt.p2': 'Ya sea maridando vinos con una cena de varios tiempos, preparando cócteles sin alcohol con agua de pipa para los niños o manteniendo cervezas frías y sangría durante una tarde de piscina, nos encargamos de toda la preparación, cristalería, hielo y limpieza.',
    'srv.bt.f1t': 'Cócteles Tropicales de Autor',
    'srv.bt.f1d': 'Mojitos de maracuyá, margaritas picantes de jalapeño ahumado, Guaro Sours ticos y piñas coladas.',
    'srv.bt.f2t': 'Mocktails Artesanales Sin Alcohol',
    'srv.bt.f2d': 'Refrescos prensados en frío de sandía y menta, té frío de jamaica y batidos de coco fresco.',
    'srv.bt.f3t': 'Montaje de Bar Llave en Mano',
    'srv.bt.f3d': 'Aportamos cocteleras, coladores, guarniciones, siropes artesanales y servicio profesional.',
    'srv.bt.cta': 'RESERVAR SERVICIO DE BARTENDER',

    // Service: Grocery Shopping
    'srv.gr.title': 'Compras y Abastecimiento de Villa',
    'srv.gr.heroDesc': 'Llega a tu villa y comienza tus vacaciones de inmediato. Disfruta bebidas frías, bocadillos artesanales y un refrigerador lleno de productos locales frescos desde el primer minuto.',
    'srv.gr.heroCta': 'SOLICITAR ABASTECIMIENTO',
    'srv.gr.sub': 'Llegada Sin Complicaciones',
    'srv.gr.h2': 'Evita las Filas del Supermercado en Vacaciones',
    'srv.gr.lead': 'Después de un largo vuelo a San José y el recorrido hacia Quepos y Manuel Antonio, lo último que deseas es pasar tu primera tarde en supermercados llenos.',
    'srv.gr.p1': 'Con el servicio de abastecimiento previo del Chef Marcos Mena, solo envíanos tu lista personalizada con anticipación. Nuestro equipo compra en las mejores ferias del agricultor, carnicerías especializadas y tiendas orgánicas de Quepos para dejar tu villa lista antes de tu llegada.',
    'srv.gr.p2': 'Desde cervezas Imperial bien frías, Sauvignon Blanc y jugos tropicales locales hasta snacks orgánicos, café en grano, chips artesanales, salsa, guacamole y favoritos para niños, tu cocina estará surtida y ordenada.',
    'srv.gr.f1t': 'Lista de Compras Personalizada',
    'srv.gr.f1d': 'Indícanos tus marcas favoritas, leches vegetales, snacks, vinos, cervezas y básicos de despensa.',
    'srv.gr.f2t': 'Frescura Seleccionada de Feria del Agricultor',
    'srv.gr.f2d': 'Frutas tropicales en su punto, aguacates frescos, panes artesanales y café local recién tostado.',
    'srv.gr.f3t': 'Coordinación Previa a tu Llegada',
    'srv.gr.f3d': 'Coordinamos directamente con el administrador de tu villa para surtir tu refrigerador antes de tu check-in.',
    'srv.gr.cta': 'RESERVAR ABASTECIMIENTO'
  };

  function applyLanguage(lang) {
    const validLang = lang === 'es' ? 'es' : 'en';
    localStorage.setItem('chef_marcos_lang', validLang);
    document.documentElement.lang = validLang;

    // Update page title if body has data-page-title-key
    const titleKey = document.body.dataset.pageTitleKey;
    if (titleKey) {
      if (!document.body.dataset.titleEn) {
        document.body.dataset.titleEn = document.title;
      }
      document.title = (validLang === 'es' && ES_TRANSLATIONS[titleKey])
        ? ES_TRANSLATIONS[titleKey]
        : document.body.dataset.titleEn;
    }

    // Plain text elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (el.dataset.i18nEn === undefined) {
        el.dataset.i18nEn = el.textContent;
      }
      if (validLang === 'es' && ES_TRANSLATIONS[key]) {
        el.textContent = ES_TRANSLATIONS[key];
      } else {
        el.textContent = el.dataset.i18nEn;
      }
    });

    // Rich HTML elements (with <em>, <strong>, etc.)
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.dataset.i18nHtml;
      if (el.dataset.i18nHtmlEn === undefined) {
        el.dataset.i18nHtmlEn = el.innerHTML;
      }
      if (validLang === 'es' && ES_TRANSLATIONS[key]) {
        el.innerHTML = ES_TRANSLATIONS[key];
      } else {
        el.innerHTML = el.dataset.i18nHtmlEn;
      }
    });

    // Placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (el.dataset.i18nPlaceholderEn === undefined) {
        el.dataset.i18nPlaceholderEn = el.getAttribute('placeholder') || '';
      }
      if (validLang === 'es' && ES_TRANSLATIONS[key]) {
        el.setAttribute('placeholder', ES_TRANSLATIONS[key]);
      } else {
        el.setAttribute('placeholder', el.dataset.i18nPlaceholderEn);
      }
    });

    // Update switcher buttons
    document.querySelectorAll('.lang-btn').forEach(btn => {
      const isActive = btn.dataset.lang === validLang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  // Bind switcher buttons
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.dataset.lang);
    });
  });

  // Apply saved language on load
  const savedLang = localStorage.getItem('chef_marcos_lang') || 'en';
  if (savedLang === 'es') {
    applyLanguage('es');
  }
});

// Suppress Netlify Injected Promo Badges, Drawers & "Powered by Netlify"
(function() {
  const killNetlify = function() {
    document.querySelectorAll('#nl-badge-frame, #nl-hud-frame, iframe[id^="nl-"], iframe[title*="Netlify"], iframe[title*="Powered by Netlify"], [class*="netlify-badge"], [id*="netlify"], div[data-netlify-badge], a[href*="netlify.com"][class*="badge"]').forEach(function(el) {
      try {
        el.remove();
      } catch (err) {}
    });
  };
  killNetlify();
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(killNetlify).observe(document.documentElement, { childList: true, subtree: true });
  }
  window.addEventListener('DOMContentLoaded', killNetlify);
  window.addEventListener('load', killNetlify);
  setInterval(killNetlify, 400);
})();
