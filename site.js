/* Dr. Arindam Das — site behaviour (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const WA = '8801672447690'
  document.documentElement.classList.add('js')

  /* ---- mobile menu ---- */
  const menuBtn = $('.menu-btn'), nav = $('#nav')
  menuBtn?.addEventListener('click', () => {
    const open = nav.classList.toggle('open')
    menuBtn.setAttribute('aria-expanded', open)
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  })
  nav?.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); menuBtn?.setAttribute('aria-expanded', false) } })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav?.classList.contains('open')) { nav.classList.remove('open'); menuBtn?.setAttribute('aria-expanded', false); menuBtn?.focus() } })

  /* ---- sticky header: compact + shadow after scrolling ---- */
  const header = $('.header')
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll()
  }

  /* ---- chamber cards: highlight matching map pin ---- */
  $$('.ccard[data-pin]').forEach(card => {
    const on = () => {
      $$('.pin[data-pin]').forEach(p => p.classList.toggle('on', p.dataset.pin === card.dataset.pin))
      const dir = $('.btn-line[href*="maps"]', card), mapBtn = $('.chambers .map .btn')
      if (dir && mapBtn) mapBtn.href = dir.href
    }
    card.addEventListener('mouseenter', on); card.addEventListener('focusin', on)
  })

  /* ---- language switch (Bangla version not built yet) ---- */
  $$('.lang button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.lang === 'bn') toast('বাংলা সংস্করণ শীঘ্রই আসছে। Bangla version coming soon.')
  }))
  function toast(msg) {
    let t = $('.toast')
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t) }
    t.textContent = msg; t.classList.add('show')
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200)
  }

  /* ---- reveal on scroll ---- */
  const els = $$('.reveal')
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { const t = en.target; t.classList.add('in'); io.unobserve(t); setTimeout(() => t.style.transitionDelay = '', 1000) }
    }), { threshold: .12, rootMargin: '0px 0px -40px 0px' })
    els.forEach((el, n) => { el.style.transitionDelay = (n % 4) * 70 + 'ms'; io.observe(el) })
  } else els.forEach(el => el.classList.add('in'))

  /* ---- year ---- */
  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear())

  /* ---- Dhaka time helpers ---- */
  const dhakaNow = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]))
    return { date: new Date(+p.year, +p.month - 1, +p.day), mins: +p.hour * 60 + +p.minute }
  }
  // Khilgaon: Sat–Thu, 5:00–9:00 pm (closed Friday = day 5)
  const KH = { open: 17 * 60, close: 21 * 60, closedDay: 5 }
  const isOpenDay = d => d.getDay() !== KH.closedDay
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const fmtTime = m => { const h = Math.floor(m / 60), mm = m % 60; return `${(h % 12) || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }

  const now = dhakaNow()
  const todayOpen = isOpenDay(now.date) && now.mins < KH.close
  const nextOpen = (() => { const d = new Date(now.date); if (todayOpen) return d; do d.setDate(d.getDate() + 1); while (!isOpenDay(d)); return d })()
  const nextLabel = d => +d === +now.date ? 'Today' : (+d - +now.date === 864e5 ? 'Tomorrow' : DAY[d.getDay()])

  $$('[data-today]').forEach(el => {
    const label = $('[data-today-label]', el), title = $('[data-today-title]', el), pill = $('[data-today-pill]', el)
    if (todayOpen) {
      if (label && label.textContent.trim() === 'Today') label.textContent = `Today · ${DAY[now.date.getDay()]} ${now.date.getDate()} ${MON[now.date.getMonth()]}`
    } else {
      el.classList.add('closed')
      const when = nextLabel(nextOpen)
      if (label) label.textContent = `Next chamber · ${when}`
      if (title) title.textContent = 'Khilgaon chamber'
      if (pill) { pill.textContent = `Opens ${when.toLowerCase() === 'tomorrow' ? 'tomorrow' : when}`; pill.classList.add('off') }
    }
  })
  $$('[data-open="khilgaon"]').forEach(p => { if (!todayOpen) { p.textContent = 'Closed now'; p.classList.add('off') } })
  $$('[data-next="khilgaon"]').forEach(b => {
    const startMins = todayOpen ? Math.max(KH.open, Math.ceil((now.mins + 30) / 30) * 30) : KH.open
    b.textContent = `${nextLabel(nextOpen)}, ${fmtTime(startMins >= KH.close ? KH.open : startMins)}*`
  })

  /* ---- FAQ: one open at a time ---- */
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) $$('.faq details').forEach(o => { if (o !== d) o.open = false })
  }))

  /* ---- testimonials slider ---- */
  const track = $('.ttrack')
  if (track) {
    let idx = 0
    const cards = $$('.tquote', track)
    const perView = () => innerWidth > 1180 ? 2 : 1
    const go = n => {
      const max = Math.max(0, cards.length - perView())
      idx = Math.min(Math.max(n, 0), max)
      const step = cards[0].getBoundingClientRect().width + 22
      track.style.transform = `translateX(${-idx * step}px)`
      $('[data-t="prev"]').disabled = idx === 0
      $('[data-t="next"]').disabled = idx === max
    }
    $('[data-t="prev"]').onclick = () => go(idx - 1)
    $('[data-t="next"]').onclick = () => go(idx + 1)
    addEventListener('resize', () => go(idx))
    let x0 = null
    track.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true })
    track.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); x0 = null })
    go(0)
  }

  /* ---- search + category filters (treatments, health) ---- */
  const searchForm = $('form[data-filter]')
  if (searchForm) {
    const items = $$(searchForm.dataset.filter)
    const input = $('input', searchForm), count = $('[data-count]'), empty = $('[data-empty]')
    let cat = ''
    const apply = () => {
      const q = input.value.trim().toLowerCase()
      let shown = 0
      items.forEach(el => {
        const okQ = !q || el.textContent.toLowerCase().includes(q)
        const okC = !cat || (el.dataset.cat || '').split(' ').includes(cat)
        el.hidden = !(okQ && okC)
        if (!el.hidden) shown++
      })
      if (count) count.textContent = `Showing ${shown} of ${items.length}`
      empty?.classList.toggle('show', shown === 0)
    }
    input.addEventListener('input', apply)
    searchForm.addEventListener('submit', e => { e.preventDefault(); apply(); (items.find(el => !el.hidden))?.scrollIntoView({ behavior: 'smooth', block: 'center' }) })
    $$('.filters button').forEach(b => b.addEventListener('click', () => {
      $$('.filters button').forEach(o => o.setAttribute('aria-pressed', o === b))
      cat = b.dataset.cat; apply()
    }))
  }

  /* ---- chamber booking widget ---- */
  const bk = $('[data-booker]')
  if (bk) {
    const daysEl = $('[data-days]', bk), slotsEl = $('[data-slots]', bk), summary = $('[data-summary]', bk), book = $('[data-book]', bk)
    const CH = {
      khilgaon: { title: 'Khilgaon chamber', short: 'Khilgaon', addr: 'Atish Dipankar Road, near Basabo Buddha Mandir, Khilgaon, Dhaka 1214', maps: 'https://www.google.com/maps/search/?api=1&query=Atish+Dipankar+Road+Basabo+Buddha+Mandir+Khilgaon+Dhaka' },
      gastro: { title: 'Gastroliver Institute', short: 'Gastroliver Inst.', addr: 'National Gastroliver Institute & Hospital, Mohakhali, Dhaka 1212', maps: 'https://www.google.com/maps/search/?api=1&query=National+Gastroliver+Institute+and+Hospital+Mohakhali+Dhaka' }
    }
    let chamber = 'khilgaon', day = null, slot = null
    const days = [...Array(7)].map((_, n) => { const d = new Date(now.date); d.setDate(d.getDate() + n); return d })
    const slotTimes = [];for (let m = KH.open; m < KH.close; m += 30) slotTimes.push(m)

    const renderDays = () => {
      daysEl.innerHTML = ''
      days.forEach((d, n) => {
        const b = document.createElement('button'); b.type = 'button'
        const closed = chamber === 'khilgaon' && (!isOpenDay(d) || (n === 0 && now.mins >= KH.close - 30))
        b.disabled = closed
        b.innerHTML = `${DAY[d.getDay()]}<b>${d.getDate()}</b>${closed ? 'Closed' : (n === 0 ? 'Today' : MON[d.getMonth()])}`
        b.setAttribute('aria-pressed', day && +day === +d)
        b.setAttribute('aria-label', `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}${closed ? ', closed' : ''}`)
        b.onclick = () => { day = d; slot = null; renderDays(); renderSlots(); update() }
        daysEl.append(b)
      })
    }
    const renderSlots = () => {
      slotsEl.innerHTML = ''
      $('[data-pick-label]', bk).textContent = day ? `Pick a time · ${DAY[day.getDay()]} ${day.getDate()} ${MON[day.getMonth()]}` : 'Pick a day first'
      slotTimes.forEach(m => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = fmtTime(m)
        b.disabled = !day || (+day === +now.date && m <= now.mins)
        b.setAttribute('aria-pressed', slot === m)
        b.onclick = () => { slot = m; renderSlots(); update() }
        slotsEl.append(b)
      })
    }
    const update = () => {
      const c = CH[chamber]
      const parts = [day && `${DAY[day.getDay()]} ${day.getDate()} ${MON[day.getMonth()]}`, chamber === 'khilgaon' && slot != null && fmtTime(slot), c.short].filter(Boolean)
      summary.textContent = day ? parts.join(' · ') : 'Choose a day' + (chamber === 'khilgaon' ? ' and time' : '')
      const msg = `Hello, I would like a serial with Dr. Arindam Das.\nChamber: ${c.title}\nDay: ${day ? parts[0] : 'flexible'}${chamber === 'khilgaon' && slot != null ? `\nTime: ${fmtTime(slot)}` : ''}\nName: \nPlease confirm my serial.`
      book.href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`
    }
    const setChamber = key => {
      chamber = key; day = null; slot = null
      $$('[data-tab]', bk).forEach(t => t.setAttribute('aria-selected', t.dataset.tab === key))
      $$('.cg[data-chamber]').forEach(c => c.classList.toggle('active', c.dataset.chamber === key))
      $('[data-bk-title]', bk).textContent = CH[key].title
      $('[data-slot-wrap]', bk).hidden = key !== 'khilgaon'
      $('[data-gastro-note]', bk).hidden = key === 'khilgaon'
      const addr = $('[data-addr]'), dir = $('[data-dir]'), pinLab = $('.side-info .pin span')
      if (addr) addr.textContent = CH[key].addr
      if (dir) dir.href = CH[key].maps
      if (pinLab) pinLab.textContent = CH[key].title
      const firstOpen = days.find((d, n) => key !== 'khilgaon' || (isOpenDay(d) && !(n === 0 && now.mins >= KH.close - 30)))
      day = firstOpen
      renderDays(); renderSlots(); update()
    }
    $$('[data-tab]', bk).forEach(t => t.onclick = () => setChamber(t.dataset.tab))
    $$('.cg[data-chamber]').forEach(c => c.onclick = () => { setChamber(c.dataset.chamber); bk.scrollIntoView({ behavior: 'smooth', block: 'start' }) })
    setChamber('khilgaon')
  }

  /* ---- appointment forms → WhatsApp ---- */
  $$('.appt-form').forEach(form => {
    const { date, problem, place } = form.elements
    date.min = `${now.date.getFullYear()}-${String(now.date.getMonth() + 1).padStart(2, '0')}-${String(now.date.getDate()).padStart(2, '0')}`
    const topic = new URLSearchParams(location.search).get('topic')
    if (topic && problem && !problem.value) problem.value = `About: ${topic}`
    const note = $('.form-note', form)
    form.addEventListener('submit', e => {
      e.preventDefault()
      if (!form.checkValidity()) {
        const bad = $$('input,select,textarea', form).find(f => !f.checkValidity())
        note.textContent = bad?.name === 'phone' ? 'Please enter a valid phone number.' : 'Please fill in your name, phone and preferred date.'
        bad?.focus(); return
      }
      const d = Object.fromEntries(new FormData(form))
      const nice = new Date(d.date + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
      const msg = `Hello, I would like to request an appointment with Dr. Arindam Das.\nName: ${d.name}\nPhone: ${d.phone}\nChamber: ${d.place}\nPreferred date: ${nice}${d.problem ? `\nProblem: ${d.problem}` : ''}\nPlease confirm my serial.`
      note.textContent = 'Opening WhatsApp… the chamber will confirm your serial.'
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
    })
  })
})()
