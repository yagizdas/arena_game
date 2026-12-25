export const createEl = (tag, className, text) => {
  const i = document.createElement(tag);
  if (className) {
    i.className = className;
  }
  if (text != null) {
    i.textContent = text;
  }
  return i;
};

export const $ = (selector) => document.querySelector(selector);

export const setProp = (el, key, value) => {
  if (el[key] !== value) {
    el[key] = value;
  }
};

export const toggleClass = (el, name, on) => {
  if (el.classList.contains(name) !== !!on) {
    el.classList.toggle(name, !!on);
  }
};

export const setCssVar = (el, name, value) => {
  if (el["$" + name] !== value) {
    el["$" + name] = value;
    el.style.setProperty(name, value);
  }
};

export const $$ = (selector) => [...document.querySelectorAll(selector)];
export const rootEl = document.documentElement;
export const bodyEl = document.body;
export const REDUCED_MOTION = matchMedia("(prefers-reduced-motion:reduce)").matches;
