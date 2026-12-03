const dialog = document.querySelector('#coroner-notice');
const trigger = document.querySelector('#coroner-notice-trigger');

if (dialog instanceof HTMLDialogElement && trigger instanceof HTMLButtonElement) {
  const frame = dialog.querySelector('.coroner-notice__frame');
  const closeButtons = dialog.querySelectorAll('.coroner-notice__close, .coroner-notice__return');

  trigger.addEventListener('click', () => {
    if (dialog.open) return;
    if (frame) frame.scrollTop = 0;
    dialog.showModal();
  });

  closeButtons.forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });

  // Keep the current scene in place; native dialog also restores focus to the trigger.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
