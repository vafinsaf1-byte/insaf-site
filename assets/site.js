(function () {
        "use strict";
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        /* ---------- nav ---------- */
        var nav = document.getElementById("nav");
        var burger = document.getElementById("burger");
        var onScroll = function () {
          nav.classList.toggle("is-scrolled", window.scrollY > 12);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
        burger.addEventListener("click", function () {
          var open = nav.classList.toggle("is-open");
          burger.setAttribute("aria-expanded", open ? "true" : "false");
        });
        document.querySelectorAll(".nav__links a").forEach(function (a) {
          a.addEventListener("click", function () {
            nav.classList.remove("is-open");
            burger.setAttribute("aria-expanded", "false");
          });
        });

        /* active section highlight (only in-page anchors) */
        var links = [].slice.call(document.querySelectorAll(".nav__links a"));
        var sections = links
          .map(function (a) {
            var href = a.getAttribute("href");
            if (!href || href.charAt(0) !== "#") return null;
            return document.querySelector(href);
          })
          .filter(Boolean);
        if ("IntersectionObserver" in window && sections.length) {
          var secObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              if (en.isIntersecting) {
                links.forEach(function (a) {
                  a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id);
                });
              }
            });
          }, { rootMargin: "-40% 0px -55% 0px" });
          sections.forEach(function (s) { secObs.observe(s); });
        }

        /* ---------- theme ---------- */
        var rootEl = document.documentElement;
        var themeBtn = document.getElementById("themeToggle");
        var SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
        var MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
        var applyTheme = function (t, save) {
          rootEl.setAttribute("data-theme", t);
          themeBtn.innerHTML = t === "light" ? MOON : SUN;
          themeBtn.setAttribute("aria-label", t === "light" ? "Включить тёмную тему" : "Включить светлую тему");
          var m = document.querySelector('meta[name="theme-color"]');
          if (m) m.setAttribute("content", t === "light" ? "#f4f7fb" : "#0a0e13");
          if (window.__meshSetTheme) window.__meshSetTheme(t);
          if (save) { try { localStorage.setItem("vfr-theme", t); } catch (e) {} }
        };
        var savedTheme = "light";
        try { savedTheme = localStorage.getItem("vfr-theme") || "light"; } catch (e) {}
        applyTheme(savedTheme === "dark" ? "dark" : "light", false);
        themeBtn.addEventListener("click", function () {
          applyTheme(rootEl.getAttribute("data-theme") === "light" ? "dark" : "light", true);
        });

        /* ---------- reveal on scroll (IO + rect-check fallback) ---------- */
        var revealEls = [].slice.call(document.querySelectorAll(".reveal"));
        var reveal = function (el) { el.classList.add("is-visible"); };
        if (reduced || !("IntersectionObserver" in window)) {
          revealEls.forEach(reveal);
        } else {
          var revObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              if (en.isIntersecting) {
                reveal(en.target);
                revObs.unobserve(en.target);
              }
            });
          }, { threshold: 0.12 });
          revealEls.forEach(function (el) { revObs.observe(el); });

          /* fallback: rect pass on scroll/resize — works even if IO callbacks stall */
          var rectPass = function () {
            var limit = window.innerHeight * 0.92;
            for (var i = 0; i < revealEls.length; i++) {
              var el = revealEls[i];
              if (el.classList.contains("is-visible")) continue;
              var r = el.getBoundingClientRect();
              if (r.top < limit && r.bottom > 0) reveal(el);
            }
          };
          window.addEventListener("scroll", rectPass, { passive: true });
          window.addEventListener("resize", rectPass, { passive: true });
          window.addEventListener("load", rectPass);
          rectPass();
        }

        /* ---------- counters ---------- */
        var counters = [].slice.call(document.querySelectorAll(".counter"));
        var animate = function (el) {
          if (el.dataset.done) return;
          el.dataset.done = "1";
          var target = parseInt(el.getAttribute("data-target"), 10) || 0;
          if (reduced) { el.textContent = target; return; }
          el.textContent = "0";
          var done = function () { el.textContent = target; };
          if (!window.requestAnimationFrame) { done(); return; }
          var start = null;
          var dur = 1200;
          var raf = window.requestAnimationFrame;
          var step = function (ts) {
            if (start === null) start = ts;
            var p = Math.min((ts - start) / dur, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(eased * target);
            if (p < 1) raf(step);
          };
          raf(step);
          setTimeout(done, dur + 400); /* guarantee final value even if rAF stalls */
        };
        var counterPass = function () {
          var limit = window.innerHeight * 0.9;
          counters.forEach(function (el) {
            if (el.dataset.done) return;
            var r = el.getBoundingClientRect();
            if (r.top < limit && r.bottom > 0) animate(el);
          });
        };
        window.addEventListener("scroll", counterPass, { passive: true });
        window.addEventListener("resize", counterPass, { passive: true });
        setTimeout(counterPass, 300);

        /* ---------- tabs ---------- */
        var tabBtns = [].slice.call(document.querySelectorAll(".tab-btn"));
        var panels = [].slice.call(document.querySelectorAll(".tab-panel"));
        tabBtns.forEach(function (btn) {
          btn.addEventListener("click", function () {
            tabBtns.forEach(function (b) {
              var on = b === btn;
              b.classList.toggle("is-active", on);
              b.setAttribute("aria-selected", on ? "true" : "false");
            });
            panels.forEach(function (p) {
              p.classList.toggle("is-active", p.id === btn.getAttribute("data-tab"));
            });
          });
        });

        /* ---------- mesh canvas ---------- */
        var canvas = document.getElementById("mesh");
        if (canvas && !reduced && canvas.getContext) {
          var ctx = canvas.getContext("2d");
          var nodes = [];
          var N = 64;
          var LINK = 150;
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          var w = 0, h = 0, running = true;
          var meshTheme = (rootEl.getAttribute("data-theme") === "light") ? "light" : "dark";
          var meshColors = {
            dark: {
              line: function (a) { return "rgba(94, 158, 255, " + a.toFixed(3) + ")"; },
              node: "rgba(48, 227, 195, 0.75)"
            },
            light: {
              line: function (a) { return "rgba(47, 124, 246, " + (a * 0.85).toFixed(3) + ")"; },
              node: "rgba(15, 118, 110, 0.5)"
            }
          };
          window.__meshSetTheme = function (t) {
            meshTheme = (t === "light") ? "light" : "dark";
            draw();
          };

          var resize = function () {
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            canvas.style.width = w + "px";
            canvas.style.height = h + "px";
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          };
          var seed = function () {
            nodes = [];
            for (var i = 0; i < N; i++) {
              nodes.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.35,
                vy: (Math.random() - 0.5) * 0.35,
                r: Math.random() * 1.6 + 0.6
              });
            }
          };
          resize();
          seed();
          window.addEventListener("resize", function () { resize(); seed(); });

          document.addEventListener("visibilitychange", function () {
            running = !document.hidden;
            if (running) requestAnimationFrame(tick);
          });

          var mouse = { x: -9999, y: -9999 };
          window.addEventListener("pointermove", function (e) {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
          }, { passive: true });

          var draw = function () {
            ctx.clearRect(0, 0, w, h);
            var i, j, dx, dy, dist, a;
            for (i = 0; i < nodes.length; i++) {
              var n = nodes[i];
              n.x += n.vx;
              n.y += n.vy;
              if (n.x < 0 || n.x > w) n.vx *= -1;
              if (n.y < 0 || n.y > h) n.vy *= -1;
              dx = n.x - mouse.x; dy = n.y - mouse.y;
              dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 120 && dist > 0.01) {
                n.x += (dx / dist) * 0.6;
                n.y += (dy / dist) * 0.6;
              }
            }
            for (i = 0; i < nodes.length; i++) {
              for (j = i + 1; j < nodes.length; j++) {
                dx = nodes[i].x - nodes[j].x;
                dy = nodes[i].y - nodes[j].y;
                dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < LINK) {
                  a = (1 - dist / LINK) * 0.32;
                  ctx.strokeStyle = meshColors[meshTheme].line(a);
                  ctx.lineWidth = 1;
                  ctx.beginPath();
                  ctx.moveTo(nodes[i].x, nodes[i].y);
                  ctx.lineTo(nodes[j].x, nodes[j].y);
                  ctx.stroke();
                }
              }
            }
            for (i = 0; i < nodes.length; i++) {
              var n2 = nodes[i];
              ctx.fillStyle = meshColors[meshTheme].node;
              ctx.beginPath();
              ctx.arc(n2.x, n2.y, n2.r, 0, Math.PI * 2);
              ctx.fill();
            }
          };
          var tick = function () {
            if (!running) return;
            draw();
            requestAnimationFrame(tick);
          };
          draw(); /* static first frame even if rAF is throttled */
          requestAnimationFrame(tick);
        }

        /* ---------- цели Метрики (109049252) ---------- */
        var metrikaGoal = function (name) {
          if (typeof window.ym !== "function") return;
          try { window.ym(109049252, "reachGoal", name); } catch (e) {}
        };
        document.addEventListener(
          "click",
          function (e) {
            var t = e.target;
            var a = t && t.closest ? t.closest("a[href]") : null;
            if (!a) return;
            var href = a.getAttribute("href") || "";
            if (href.indexOf("tel:") === 0) metrikaGoal("phone_click");
            if (href.indexOf("t.me/") !== -1) metrikaGoal("telegram_click");
            if (href.indexOf("max.ru") !== -1) metrikaGoal("max_click");
          },
          true
        );

        /* ---------- форма заявки: приём на своём сервере ---------- */
        var LEAD_API = "https://check.vafinsaf.ru/api/lead";
        document.querySelectorAll("form[data-lead]").forEach(function (f) {
          var ok = f.querySelector(".lead-form__ok");
          var okHTML = ok ? ok.innerHTML : "";
          var field = function (name) {
            var el = f.querySelector('[name="' + name + '"]');
            return el ? el.value.trim() : "";
          };
          f.addEventListener("submit", function (e) {
            e.preventDefault();
            var payload = {
              site: "www",
              name: field("recipient[recipient_values_attributes][723030][value]"),
              email: field("recipient[email]"),
              phone: field("recipient[recipient_values_attributes][723032][value]"),
              company: field("recipient[recipient_values_attributes][723031][value]"),
              message: field("recipient[recipient_values_attributes][723033][value]"),
              hp: field("recipient[name]"),
              hp2: field("company_site")
            };
            if (payload.hp || payload.hp2) return; /* бот: молча */
            var btn = f.querySelector('[type="submit"]');
            var settled = false;
            if (btn) btn.disabled = true;
            /* после прошлой ошибки возвращаем исходное сообщение */
            if (ok) {
              ok.classList.remove("lead-form__ok--err");
              ok.hidden = true;
              ok.innerHTML = okHTML;
            }
            var settle = function (good) {
              if (settled) return;
              settled = true;
              if (!good && btn) btn.disabled = false;
              if (good) {
                f.classList.add("is-sent");
                metrikaGoal("lead_form_sent");
              }
              if (ok) {
                ok.hidden = false;
                if (!good) {
                  ok.classList.add("lead-form__ok--err");
                  ok.innerHTML =
                    'Не получилось отправить. Напишите сразу на почту <a class="link-inline" href="mailto:vafinsaf1@gmail.com">vafinsaf1@gmail.com</a> или позвоните: <a class="link-inline" href="tel:+79196866816">+7 919 686-68-16</a>.';
                }
              }
            };
            var timer = setTimeout(function () { settle(false); }, 12000);
            fetch(LEAD_API, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=UTF-8" },
              body: JSON.stringify(payload)
            }).then(function (r) {
              clearTimeout(timer);
              settle(r.ok);
            }).catch(function () {
              clearTimeout(timer);
              settle(false);
            });
          });
        });
      })();
