/* ================= برستيج — غلاف أوفلاين =================
   الـservice worker ده بيكاش الصفحة بس (الغلاف)، مش البيانات.
   - أي طلب مش من نفس الأصل (نداءات السيرفر على script.google.com) بيعدّي
     زي ما هو، ومفيش أي كاش بيتلمس.
   - صفحة البرنامج: بتيجي من النت الأول كل مرة (فمفيش نسخة قديمة وانت متصل)،
     ولو النت قطع بترجع من الكاش.
   - build.txt (كشف النسخة الجديدة) بيعدّي للنت دايمًا ومش بيتكاش.
   الكاش بيتغير اسمه مع كل نشر (VER) فالنسخة القديمة بتتمسح لوحدها. */
var VER = 'prestige-staff-shell-b20261219-224800';
var BASE = new URL('./', self.registration ? self.registration.scope : self.location.href).pathname;

function isShell(u){
  return u.pathname === BASE || u.pathname === BASE + 'index.html';
}

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(VER)
      .then(function(c){ return c.addAll([BASE, BASE + 'index.html']); })
      .catch(function(){})
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if (k !== VER && k.indexOf('prestige-staff') === 0) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var u;
  try { u = new URL(req.url); } catch (err) { return; }
  /* مش من نفس الأصل = نداء سيرفر/أي حاجة تانية: مفيش تدخّل */
  if (u.origin !== self.location.origin) return;
  /* كشف النسخة الجديدة لازم يشوف النت */
  if (u.pathname === BASE + 'build.txt') return;
  /* بس صفحة البرنامج نفسها اللي بتتكاش — أي صفحة تانية بتعدي للنت */
  if (isShell(u)){
    e.respondWith(
      fetch(req).then(function(res){
        if (res && res.ok){
          var copy = res.clone();
          caches.open(VER).then(function(c){ c.put(BASE + 'index.html', copy); }).catch(function(){});
        }
        return res;
      }).catch(function(){
        return caches.match(BASE + 'index.html').then(function(hit){
          if (hit) return hit;
          return caches.match(BASE);
        }).then(function(hit){
          return hit || new Response('<h1 dir="rtl">مفيش نسخة محفوظة على الجهاز</h1>', {headers:{'Content-Type':'text/html; charset=utf-8'}});
        });
      })
    );
  }
});
