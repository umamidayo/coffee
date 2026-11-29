'use strict';
// What's new in each version, shown on the What's new page (coffee://whats-new,
// opened from Settings → About).
//
// Newest first. Keep the version being released plus the three before it
// (the page shows at most four); drop older ones when you add a new one.
// `npm run release` refuses to publish a version that has no notes here.
//
// Write for people using Coffee, not for developers: what they can do now
// and what got better, in plain words.

module.exports = [
  {
    version: '0.1.20',
    date: '2026-11-29',
    title: 'Downloads that come to you',
    sections: [
      {
        heading: 'Downloads',
        media: { src: 'media/download-drag.gif', alt: 'A finished download pops up under the download button and is dragged straight into a folder.' },
        items: [
          "When a download finishes, it pops up under the download button, ready to open with one click. No need to open the downloads list first.",
          "Downloading several files in a row? Each one joins the popup as it finishes.",
          "The popup tucks itself away after a few seconds (it stays while your pointer is over it). Anything you didn't open waits behind the download button, which glows and shows how many files are new.",
          "Drag a finished file out of the downloads list straight into a folder, an email or a chat.",
          "Prefer to pick the spot yourself? Turn on Ask where to save each file in Settings → Downloads.",
          "A download that fails now tells you, and Try again picks up where it stopped when the site allows it.",
        ],
      },
      {
        heading: 'Safety & privacy',
        items: [
          "Opening a program or installer from the downloads list (like an .exe or .msi) now asks you first, so a stray click can't run it.",
          "A site that tries to download several files at once has to ask first. Coffee remembers your answer for that site (but not in private windows).",
          "Sites now open over a secure connection (HTTPS) whenever they support it. If one doesn't, Coffee tells you before loading it, so you can go back or continue. You can turn this off in Settings → Privacy.",
          "New in Settings → Privacy: Clear data when Coffee closes. Each time you quit, Coffee forgets your history, cookies, site data and the downloads list.",
        ],
      },
    ],
  },
  {
    version: '0.1.19',
    date: '2026-11-24',
    title: 'See every match at once',
    sections: [
      {
        heading: 'Find in page',
        items: [
          "Find in page (Ctrl+F) now lists every match under the find box, with the words around it, grouped under the heading it sits in.",
          "Click a match in the list to jump straight to it. The page scrolls it into view even if the list was covering it.",
          "The current match is highlighted in the list as you step with Enter, Shift+Enter or the up and down arrows.",
          "Prefer the plain find box? The list button in the find bar turns the list off (or back on), and Coffee remembers your choice.",
        ],
      },
      {
        heading: 'Fixes',
        items: [
          "Double-clicking a tab's close button no longer closes the tab next to it as well.",
        ],
      },
    ],
  },
  {
    version: '0.1.18',
    date: '2026-11-20',
    title: 'Glance, and themes that are yours',
    sections: [
      {
        heading: 'Glance',
        items: [
          "Alt+click a link (or right-click it and choose Open link in Glance) to open it in a floating preview over the page, without making a tab.",
          "Right-click selected text and choose Search to see the results in Glance.",
          "Glance has Back, Forward and Reload. Open as tab turns it into a tab, keeping the page just as it is, or send it to split view. Esc or a click outside closes it.",
        ],
      },
      {
        heading: 'Themes',
        items: [
          "Make any preset your own: the pencil on its card makes a copy you can change.",
          "Give your themes a two-tone or gradient frame and a second accent color.",
          "Copy a color and paste it into another part, or paste one in from anywhere (#hex or rgb).",
          "Edit or delete your themes any time. Deleting now asks first.",
          "The presets got a refresh so no two look alike, and there are three new ones: Aurora, Sunset, and Espresso & Cream.",
        ],
      },
      {
        heading: 'Saving',
        items: [
          "Save page as (Ctrl+S): the whole page, a single file, or a PDF. Sites that use Ctrl+S themselves still get it.",
          "Right-click an image and choose Save image as to pick where it goes. This now works on any image, including ones from image search.",
        ],
      },
      {
        heading: 'Safer full screen',
        items: [
          "When a site goes full screen, a notice shows which site it is and how to leave (Esc), so a full-screen page can't pretend to be something else. Move the pointer to the top edge to see it again.",
        ],
      },
      {
        heading: 'Fixes',
        items: [
          "Dragging a tab onto the page now shows where it will open, side by side with the tab that stays.",
          "Right-click the title bar, then click elsewhere on it: the menu now closes.",
        ],
      },
    ],
  },
  {
    version: '0.1.17',
    date: '2026-11-20',
    title: 'Private windows, and a lighter ad blocker',
    sections: [
      {
        heading: 'Private windows',
        items: [
          'Ctrl+Shift+N now opens a private window instead of a private tab. Everything you open from it stays private: links, new tabs, duplicates and bookmarks.',
          'Private and normal tabs never mix. A private window has a violet frame and "(Private)" in its title, and tabs can\'t be moved between private and normal windows.',
          'Right-click a link and choose "Open link in private window" to open it in your private window.',
          'Settings, History and What\'s new always open in a normal window.',
        ],
      },
      {
        heading: 'Faster and lighter',
        items: [
          'The ad blocker uses about 130 MB less memory. Updating the filter lists now happens in the background without leaving that memory behind.',
          'Turning ad blocking off now frees its memory too.',
        ],
      },
      {
        heading: 'Also',
        items: [
          'Tabs on top with icons only now show a close button when you hover them.',
          'The ⋮ menu has "Show tab titles", the same switch as in Settings.',
        ],
      },
    ],
  },
];
