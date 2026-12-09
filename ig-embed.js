/*
 * Instagram 公式埋め込み(押したときだけ読み込む)
 *
 * 使い方: 実例の行 <article class="exrow" data-ig="https://www.instagram.com/reel/XXXX/"> に
 * 投稿のURLを入れる。data-ig が空の行は何もしない(見本の行)。
 *
 * - ページを開いただけでは Instagram のスクリプトを読み込まない(押した人だけ)。
 * - 埋め込みが使えない投稿(投稿者が埋め込みを切っている等)でも、
 *   行の文章と「Instagramで開く」リンクはそのまま残る。
 * - 投稿の画像はサイトに保存・転載しない。表示は Instagram 側の埋め込みだけ。
 */
(function () {
  var SCRIPT_SRC = 'https://www.instagram.com/embed.js';
  var loading = null;

  function loadScript() {
    if (window.instgrm) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.async = true;
      s.src = SCRIPT_SRC;
      s.onload = resolve;
      s.onerror = function () { loading = null; reject(new Error('embed.js')); };
      document.body.appendChild(s);
    });
    return loading;
  }

  function cleanUrl(url) {
    try {
      var u = new URL(url);
      if (!/(^|\.)instagram\.com$/.test(u.hostname)) return null;
      // /p/ID/ のほか、プロフィールから開いたときの /ユーザー名/p/ID/ も受け付ける
      var m = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)\/?$/);
      if (!m) return null;
      return 'https://www.instagram.com/' + m[1] + '/' + m[2] + '/';
    } catch (e) { return null; }
  }

  function setup(row) {
    var url = cleanUrl(row.getAttribute('data-ig') || '');
    if (!url) return;
    var bd = row.querySelector('.bd');
    if (!bd) return;

    var bar = document.createElement('span');
    bar.className = 'ig-bar';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ig-open';
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = '投稿をここで見る';
    var out = document.createElement('a');
    out.href = url;
    out.target = '_blank';
    out.rel = 'noopener';
    out.textContent = 'Instagramで開く';
    bar.appendChild(btn);
    bar.appendChild(out);

    // 見本用の「Instagramで見る」リンクがあれば置き換える
    var old = bd.querySelector('a[data-ig-link]');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    bd.appendChild(bar);

    var box = null;
    btn.addEventListener('click', function () {
      if (box) {
        var open = box.hidden;
        box.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = open ? '閉じる' : '投稿をここで見る';
        return;
      }
      box = document.createElement('div');
      box.className = 'ig-box';
      var q = document.createElement('blockquote');
      q.className = 'instagram-media';
      q.setAttribute('data-instgrm-permalink', url);
      q.setAttribute('data-instgrm-version', '14');
      var fb = document.createElement('a');
      fb.href = url;
      fb.target = '_blank';
      fb.rel = 'noopener';
      fb.textContent = 'Instagramで投稿を見る';
      q.appendChild(fb);
      box.appendChild(q);
      row.insertAdjacentElement('afterend', box);
      btn.setAttribute('aria-expanded', 'true');
      btn.textContent = '読み込み中…';
      btn.disabled = true;
      loadScript().then(function () {
        window.instgrm.Embeds.process();
        btn.textContent = '閉じる';
      }, function () {
        box.innerHTML = '<p class="ig-err">投稿を読み込めませんでした。<a href="' + url +
          '" target="_blank" rel="noopener">Instagramで開く</a></p>';
        btn.textContent = '閉じる';
      }).then(function () { btn.disabled = false; });
    });
  }

  function init() {
    var rows = document.querySelectorAll('.exrow[data-ig]');
    for (var i = 0; i < rows.length; i++) setup(rows[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
