# Nomination email setup

The mausoleum nomination form sends submissions to the Coroner through FormSubmit's AJAX endpoint. The recipient address is intentionally not stored in the public source.

## One-time activation

1. Send a one-time activation request to FormSubmit for the receiving mailbox using its official setup form or endpoint.
2. Open the FormSubmit activation message in that mailbox and confirm the address.
3. Copy the generated random endpoint token from the confirmation instructions.
4. Put that token in `src/js/world/scenes/nomination-config.js` as `nominationFormSubmitToken`.
5. Submit a clearly labeled test nomination from the local preview and confirm it arrives in the receiving inbox.

Until the token is configured, the form tells visitors that email delivery is awaiting activation and does not claim that a nomination was sent. The site does not send automatic replies; the nominator's email is included as Reply-To so the Coroner can respond manually.
