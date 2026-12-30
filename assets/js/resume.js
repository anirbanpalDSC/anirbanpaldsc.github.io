(function () {
  var box = document.getElementById("jobs");
  if (!box) return;
  var jobs = Array.prototype.slice.call(box.querySelectorAll(".job")).reverse();
  function months(v) {
    if (v === "present") {
      var d = new Date();
      return d.getFullYear() * 12 + d.getMonth();
    }
    var p = v.split("-");
    return +p[0] * 12 + (+p[1] - 1);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (tag === "button") e.type = "button";
    return e;
  }
  var spans = jobs.map(function (j) {
    return [months(j.dataset.start), months(j.dataset.end)];
  });
  var min = spans[0][0];
  var max = spans[spans.length - 1][1];
  var track = el("div", "track"), years = el("div", "years meta"), picks = el("div", "picks");
  years.append(el("span", "", String(Math.floor(min / 12))), el("span", "", "Now"));
  var controls = [];
  function select(i) {
    jobs.forEach(function (j, k) {
      j.hidden = i !== -1 && k !== i;
    });
    controls.forEach(function (c, k) {
      c.forEach(function (b) {
        b.setAttribute("aria-pressed", String(k === i));
      });
    });
    all.setAttribute("aria-pressed", String(i === -1));
  }
  jobs.forEach(function (j, i) {
    var title = j.querySelector("h3").textContent;
    var bar = el("button"), pick = el("button", "", j.dataset.org);
    bar.style.left = ((spans[i][0] - min) / (max - min)) * 100 + "%";
    bar.style.width = ((spans[i][1] - spans[i][0]) / (max - min)) * 100 + "%";
    bar.title = title;
    bar.tabIndex = -1;
    bar.setAttribute("aria-label", title);
    bar.onclick = pick.onclick = function () {
      select(i);
    };
    track.append(bar);
    picks.append(pick);
    controls.push([bar, pick]);
  });
  var all = el("button", "", "Show all");
  all.onclick = function () {
    select(-1);
  };
  picks.append(all);
  box.before(track, years, picks);
  select(jobs.length - 1);
})();
