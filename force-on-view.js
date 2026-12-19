// force-on-view.js — overrides an artwork's on-view status
// Load this BEFORE bundle.js in index.html.
(function () {
  // object ID -> what to show in its `room` field
  //   "Not on View"  -> page says "Not on View"
  //   "G350"         -> page says "On View in Gallery 350"
  var FORCE_ON_VIEW = {
    "1843": "Not on View", // Adoration of the Shepherds, Jan Cossiers
  };

  function idOf(obj) {
    var raw = obj.id != null ? obj.id : obj._id;
    if (raw == null) return null;
    return String(raw).split("/").pop();
  }

  function walk(node) {
    var changed = false;
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) changed = walk(node[i]) || changed;
    } else if (node && typeof node === "object") {
      var id = idOf(node);
      if (id && FORCE_ON_VIEW[id] && "room" in node) {
        node.room = FORCE_ON_VIEW[id];
        changed = true;
      }
      if (node._source && id && FORCE_ON_VIEW[id] && node._source.room !== undefined) {
        node._source.room = FORCE_ON_VIEW[id];
        changed = true;
      }
      for (var k in node) changed = walk(node[k]) || changed;
    }
    return changed;
  }

  function patchText(text) {
    if (typeof text !== "string" || text.indexOf('"room"') === -1) return text;
    try {
      var json = JSON.parse(text);
      return walk(json) ? JSON.stringify(json) : text;
    } catch (e) {
      return text;
    }
  }

  var proto = XMLHttpRequest.prototype;
  ["responseText", "response"].forEach(function (prop) {
    var original = Object.getOwnPropertyDescriptor(proto, prop);
    if (!original || !original.get) return;
    Object.defineProperty(proto, prop, {
      configurable: true,
      get: function () {
        var value = original.get.call(this);
        if (this.readyState !== 4 || typeof value !== "string") return value;
        var key = "__forced_" + prop;
        if (this[key] === undefined || this[key + "_src"] !== value) {
          this[key + "_src"] = value;
          this[key] = patchText(value);
        }
        return this[key];
      },
    });
  });
})();
