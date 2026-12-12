'use strict';
window.coffee.on('page', ({ address, title }) => {
  document.getElementById('address').textContent = address;
  document.getElementById('title').textContent = title;
});
