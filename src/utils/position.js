export const BUTTON_POSITIONS = Object.freeze({
  '0': 'bottom-left',
  '1': 'top-right',
  '2': 'disabled',
});

export function resolveButtonPosition(options, defaults) {
  let raw;
  if (
    options &&
    Object.prototype.hasOwnProperty.call(options, 'CMF_BTN_OPTION') &&
    options.CMF_BTN_OPTION !== undefined &&
    options.CMF_BTN_OPTION !== null &&
    String(options.CMF_BTN_OPTION) !== ''
  ) {
    raw = options.CMF_BTN_OPTION;
  } else if (
    defaults &&
    Object.prototype.hasOwnProperty.call(defaults, 'CMF_BTN_OPTION') &&
    defaults.CMF_BTN_OPTION !== undefined &&
    defaults.CMF_BTN_OPTION !== null &&
    String(defaults.CMF_BTN_OPTION) !== ''
  ) {
    raw = defaults.CMF_BTN_OPTION;
  } else {
    raw = '0';
  }
  return BUTTON_POSITIONS[String(raw)] || 'bottom-left';
}
