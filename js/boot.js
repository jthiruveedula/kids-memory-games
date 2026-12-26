// Runs before the page is drawn, so a link into the game never flashes the front page.
if (location.hash.length > 1) document.documentElement.classList.add('in-app');
