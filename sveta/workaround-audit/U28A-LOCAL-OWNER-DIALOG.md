# U28a — Owner deactivation dialog, synthetic browser only

Pin: `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Chromium 158; actual OwnerLifecycleControl with fictional viewer/target.

- Without JS and before hydration, the visible enabled Deactivate account button does not open a dialog or form.
- After hydration, the modal shows target identity and stated access, public attribution, and retention consequences. Initial focus is Cancel, not Confirm.
- Cancel and Escape close the dialog and return focus without success feedback. Reopening generates a new operation identifier.
- Only document GETs, no POSTs. Confirm was not clicked. No account changed. Actual deactivation, transaction outcome, hold-at-least date and History remain OPEN.
- Evidence digest: `eb4c15af4c2265febe8c845fa1b906874fbf1fed72a9c8db59f685eb25209a8c`.
