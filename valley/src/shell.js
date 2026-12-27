// The page round the game. It holds one place at a time in a frame, covers the
// change with the view from inside the carriage, and passes on the size of the
// screen's rounded corners, which a frame cannot see for itself.
const $ = (id) => document.getElementById(id), hall = $('hall'); let frame, slow;
const edges = () => { const s = getComputedStyle($('edges')), to = frame?.contentDocument?.documentElement; if (to) for (const [k, p] of [['t', 'paddingTop'], ['r', 'paddingRight'], ['b', 'paddingBottom'], ['l', 'paddingLeft']]) to.style.setProperty('--sa-' + k, s[p]); };
function open(url) { frame?.remove(); frame = document.createElement('iframe'); frame.title = 'Inkwell Railways'; frame.allow = 'autoplay; fullscreen; web-share'; frame.onload = () => { edges(); frame.contentWindow.focus(); }; frame.src = url; document.body.prepend(frame); }
window.railway = {
  travel(url, name, picture) { $('view').src = picture; $('to').textContent = `On the way to ${name}`; $('late').hidden = true; hall.hidden = false; void hall.offsetWidth; hall.classList.add('on'); clearTimeout(slow); slow = setTimeout(() => ($('late').hidden = false), 25000); setTimeout(() => open(url), 700); },
  arrived() { clearTimeout(slow); edges(); hall.classList.remove('on'); setTimeout(() => { if (!hall.classList.contains('on')) hall.hidden = true; }, 900); },
};
$('late').onclick = () => location.reload();
addEventListener('resize', edges); document.addEventListener('gesturestart', (e) => e.preventDefault());
open('ride.html' + location.search + location.hash);
