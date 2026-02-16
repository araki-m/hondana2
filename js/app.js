(function () {
  'use strict';

  var RADIUS_KM = 2;
  var STORAGE_KEY = 'kinjo_hondana';

  // --- State ---
  var map;
  var userLatLng = null;
  var bookshelfMarkers = {};
  var userMarker = null;
  var nearbyShelves = [];

  // --- DOM ---
  var pageTop = document.getElementById('page-top');
  var pageDetail = document.getElementById('page-detail');
  var btnLocation = document.getElementById('btn-location');
  var locationInfo = document.getElementById('location-info');
  var listEl = document.getElementById('bookshelf-list');
  var detailNameEl = document.getElementById('detail-name');
  var detailMetaEl = document.getElementById('detail-meta');
  var detailRouteEl = document.getElementById('detail-route');
  var bookListEl = document.getElementById('book-list');
  var btnBack = document.getElementById('btn-back');

  // --- Dummy Books ---
  var DUMMY_BOOKS = [
    { title: '\u5C0F\u3055\u306A\u304A\u3046\u3061\u306E\u30AA\u30FC\u30D0\u30FC\u30EB', author: '\u3064\u308B\u3084\u30AB\u30E1' },
    { title: '\u706B\u82B1\u306E\u304F\u306B\u306E\u30A2\u30EA\u30B9', author: '\u68EE\u898B\u767B\u7F8E\u5F66' },
    { title: '\u30B3\u30F3\u30D3\u30CB\u4EBA\u9593', author: '\u6751\u7530\u6C99\u8036\u9999' },
    { title: '\u6D41\u6D6A\u306E\u6708', author: '\u5929\u91CE\u7D14\u5E0C' },
    { title: '\u7F8A\u3068\u92FC\u306E\u68EE', author: '\u5BAE\u4E0B\u5948\u90FD' },
    { title: '\u305D\u3057\u3066\u30D0\u30C8\u30F3\u306F\u6E21\u3055\u308C\u305F', author: '\u702C\u5C3E\u307E\u3044\u3053' },
    { title: '\u672C\u65E5\u306F\u3001\u304A\u65E5\u67C4\u3082\u3088\u304F', author: '\u539F\u7530\u30DE\u30CF' },
    { title: '\u30AB\u30E9\u30D5\u30EB', author: '\u7ACB\u5C71\u79C0\u6A39' },
    { title: '\u591C\u306E\u30D4\u30AF\u30CB\u30C3\u30AF', author: '\u5C0F\u5DDD\u7CF8\u4E43' },
    { title: '\u6C34\u66DC\u65E5\u306E\u6D88\u606F', author: '\u5C3E\u5F62\u771F\u7406\u5B50' },
    { title: '\u30E9\u30D3\u30C3\u30C8\u30DB\u30FC\u30EB', author: '\u5C0F\u5DDD\u7CF8\u4E43' },
    { title: '\u30C4\u30D0\u30AD\u6587\u5177\u5E97', author: '\u5C0F\u5DDD\u7CF8\u4E43' },
    { title: '\u306F\u3058\u3081\u3066\u306E\u304A\u3064\u304B\u3044', author: '\u77E5\u91CC\u5E78\u6075' },
    { title: '\u305D\u306E\u65E5\u306E\u307E\u3048\u306B', author: '\u702C\u5C3E\u307E\u3044\u3053' },
    { title: '\u30DC\u30BF\u30CB\u30AB\u30EB', author: '\u671D\u4E95\u307E\u304B\u3066' }
  ];

  function getBooksForShelf(shelfId) {
    var books = [];
    for (var i = 0; i < 5; i++) {
      books.push(DUMMY_BOOKS[(shelfId * 3 + i) % DUMMY_BOOKS.length]);
    }
    return books;
  }

  // --- Icons ---
  var bookshelfIcon = L.divIcon({
    className: 'bookshelf-marker',
    html: '\uD83D\uDCDA',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -18]
  });

  var userIcon = L.divIcon({
    className: 'user-marker',
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });

  // --- localStorage ---
  function saveLocation(lat, lng) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        lat: lat,
        lng: lng,
        timestamp: Date.now()
      }));
    } catch (e) { /* ignore */ }
  }

  function loadLocation() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (data && data.lat && data.lng) {
        // 24時間以内のキャッシュのみ有効
        if (Date.now() - data.timestamp < 24 * 60 * 60 * 1000) {
          return data;
        }
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  // --- Init ---
  function init() {
    map = L.map('map').setView([35.548, 139.446], 13);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(map);

    btnLocation.addEventListener('click', requestGeolocation);
    btnBack.addEventListener('click', showTopPage);

    // キャッシュがあれば復元
    var cached = loadLocation();
    if (cached) {
      applyLocation(cached.lat, cached.lng);
      locationInfo.textContent = '\u4F4D\u7F6E\u60C5\u5831\uFF1A' + cached.lat.toFixed(6) + ', ' + cached.lng.toFixed(6) + '\uFF08\u30AD\u30E3\u30C3\u30B7\u30E5\uFF09';
    }
  }

  // --- Geolocation ---
  function requestGeolocation() {
    btnLocation.disabled = true;
    btnLocation.textContent = '\u53D6\u5F97\u4E2D...';
    locationInfo.textContent = '\u4F4D\u7F6E\u60C5\u5831\uFF1A\u53D6\u5F97\u4E2D...';

    if (!navigator.geolocation) {
      locationInfo.textContent = '\u4F4D\u7F6E\u60C5\u5831\uFF1A\u304A\u4F7F\u3044\u306E\u30D6\u30E9\u30A6\u30B6\u306F\u4F4D\u7F6E\u60C5\u5831\u306B\u5BFE\u5FDC\u3057\u3066\u3044\u307E\u305B\u3093';
      resetButton();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      function (position) {
        var lat = position.coords.latitude;
        var lng = position.coords.longitude;
        saveLocation(lat, lng);
        locationInfo.textContent = '\u4F4D\u7F6E\u60C5\u5831\uFF1A' + lat.toFixed(6) + ', ' + lng.toFixed(6);
        applyLocation(lat, lng);
        resetButton();
      },
      function (error) {
        var messages = {
          1: '\u4F4D\u7F6E\u60C5\u5831\u306E\u4F7F\u7528\u304C\u8A31\u53EF\u3055\u308C\u3066\u3044\u307E\u305B\u3093',
          2: '\u4F4D\u7F6E\u60C5\u5831\u3092\u53D6\u5F97\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F',
          3: '\u4F4D\u7F6E\u60C5\u5831\u306E\u53D6\u5F97\u304C\u30BF\u30A4\u30E0\u30A2\u30A6\u30C8\u3057\u307E\u3057\u305F'
        };
        locationInfo.textContent = '\u4F4D\u7F6E\u60C5\u5831\uFF1A' + (messages[error.code] || '\u53D6\u5F97\u5931\u6557');
        resetButton();
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    );
  }

  function resetButton() {
    btnLocation.disabled = false;
    btnLocation.textContent = '\u73FE\u5728\u5730\u3092\u53D6\u5F97';
  }

  // --- Apply location & update UI ---
  function applyLocation(lat, lng) {
    userLatLng = [lat, lng];

    // User marker
    if (userMarker) map.removeLayer(userMarker);
    userMarker = L.marker(userLatLng, { icon: userIcon, zIndexOffset: 1000 })
      .addTo(map)
      .bindPopup('\u73FE\u5728\u5730');

    // Calculate distances
    BOOKSHELF_DATA.forEach(function (shelf) {
      shelf._distance = calculateDistance(lat, lng, shelf.lat, shelf.lng);
    });

    // Filter within radius & sort
    nearbyShelves = BOOKSHELF_DATA
      .filter(function (s) { return s._distance <= RADIUS_KM; })
      .sort(function (a, b) { return a._distance - b._distance; });

    // Fallback: show nearest 5
    if (nearbyShelves.length === 0) {
      nearbyShelves = BOOKSHELF_DATA.slice()
        .sort(function (a, b) { return a._distance - b._distance; })
        .slice(0, 5);
    }

    // Update markers
    clearMarkers();
    nearbyShelves.forEach(function (shelf) {
      var marker = L.marker([shelf.lat, shelf.lng], { icon: bookshelfIcon })
        .addTo(map)
        .bindPopup('<strong>' + escapeHtml(shelf.name) + '</strong><br>' + formatDistance(shelf._distance));
      bookshelfMarkers[shelf.id] = marker;
    });

    // Fit bounds
    var boundsPoints = [userLatLng];
    nearbyShelves.forEach(function (s) {
      boundsPoints.push([s.lat, s.lng]);
    });
    map.fitBounds(L.latLngBounds(boundsPoints), { padding: [40, 40] });

    // Render list
    renderList(nearbyShelves);
  }

  function clearMarkers() {
    Object.keys(bookshelfMarkers).forEach(function (id) {
      map.removeLayer(bookshelfMarkers[id]);
    });
    bookshelfMarkers = {};
  }

  // --- Render bookshelf list ---
  function renderList(shelves) {
    listEl.innerHTML = '';

    if (shelves.length === 0) {
      listEl.innerHTML = '<div class="no-results">\u8FD1\u304F\u306B\u672C\u68DA\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F</div>';
      return;
    }

    shelves.forEach(function (shelf) {
      var li = document.createElement('li');
      li.className = 'bookshelf-item';

      var nameSpan = document.createElement('span');
      nameSpan.className = 'bookshelf-name';
      nameSpan.textContent = shelf.name;
      li.appendChild(nameSpan);

      if (shelf._distance !== undefined) {
        var distSpan = document.createElement('span');
        distSpan.className = 'bookshelf-distance';
        distSpan.textContent = formatDistance(shelf._distance);
        li.appendChild(distSpan);
      }

      var arrow = document.createElement('span');
      arrow.className = 'bookshelf-arrow';
      arrow.textContent = '\u203A';
      li.appendChild(arrow);

      li.addEventListener('click', function () {
        showDetailPage(shelf);
      });

      listEl.appendChild(li);
    });
  }

  // --- Page navigation ---
  function showDetailPage(shelf) {
    pageTop.classList.add('hidden');
    pageDetail.classList.remove('hidden');

    detailNameEl.textContent = shelf.name;

    var meta = [];
    if (shelf._distance !== undefined) {
      meta.push(formatDistance(shelf._distance));
    }
    if (shelf.description) {
      meta.push(shelf.description);
    }
    detailMetaEl.textContent = meta.join(' / ');

    detailRouteEl.href = 'https://www.google.com/maps/dir/?api=1&destination=' +
      shelf.lat + ',' + shelf.lng;

    // Render books
    bookListEl.innerHTML = '';
    var books = getBooksForShelf(shelf.id);
    books.forEach(function (book) {
      var li = document.createElement('li');
      li.className = 'book-item';

      li.innerHTML =
        '<div class="book-cover">\uD83D\uDCD6</div>' +
        '<div class="book-info">' +
        '<div class="book-title">' + escapeHtml(book.title) + '</div>' +
        '<div class="book-author">' + escapeHtml(book.author) + '</div>' +
        '</div>';

      bookListEl.appendChild(li);
    });

    window.scrollTo(0, 0);
  }

  function showTopPage() {
    pageDetail.classList.add('hidden');
    pageTop.classList.remove('hidden');
    // Leaflet needs invalidateSize after becoming visible
    setTimeout(function () { map.invalidateSize(); }, 100);
  }

  // --- Util ---
  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  document.addEventListener('DOMContentLoaded', init);
})();
