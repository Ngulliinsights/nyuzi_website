/* Shared form sender: posts JSON to NYUZI.formEndpoint, or falls back to a prepared email. */
(function () {
  var cfg = window.NYUZI || {};
  function send(subject, fields) {
    if (cfg.formEndpoint) {
      var payload = Object.assign({ _subject: subject }, fields);
      return fetch(cfg.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { if (!r.ok) throw new Error('Request failed: ' + r.status); return { ok: true, mode: 'sent' }; });
    }
    var body = Object.keys(fields).filter(function (k) { return fields[k]; }).map(function (k) { return k + ': ' + fields[k]; }).join('\n');
    window.location.href = 'mailto:' + (cfg.email || '') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    return Promise.resolve({ ok: true, mode: 'email' });
  }
  window.NyuziForms = { send: send, email: cfg.email };
})();
