# U17b — no-JS confirmation landing

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Actual verify-email loader and SSR, local off-network Chromium 158, ordinary plain locale verification URL without any user, credentials or proof. Both runs 200/private/no-store/no-referrer, no auth API calls.

With JavaScript disabled, screen contains only heading “Confirm your email” and static status “Please wait…”; no instructions, links, buttons or noscript fallback. Until hydration JS-on has the same layout. After real hydration, the same plain address shows an explanatory invalid/expired alert and links to request a new confirmation or sign in. Thus the wait screen cannot finish with scripts disabled. A page explanation or safe navigation, not a mutating GET, is the needed UI distinction. No genuine verification, account or proof lifecycle was attempted. Digest 14a230167ea7a84483f1f0b40340e5a2908abe7ad737205fe6f915b838c7d2b6.
