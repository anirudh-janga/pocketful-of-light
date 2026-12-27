// One continent, one save in localStorage.
// Its own key: a valley saved by the old track-laying game is left untouched.
const KEY = 'inkwell-photo-v1';

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
