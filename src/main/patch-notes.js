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
    version: '0.1.21',
    date: '2026-12-12',
    title: 'Your own new tab page, reminders and screenshots',
    sections: [
      {
        heading: 'Make the new tab page yours',
        media: { src: 'media/newtab.gif', alt: 'Opening Customize on a new tab, choosing the Cozy look, then trying the northern lights and rolling waves backgrounds.' },
        items: [
          "Open a new tab and click Customize in the corner. Pick a ready-made look, or change one thing at a time.",
          "Choose a still or moving background, or use your own picture, GIF or video.",
          "Add a search box, pick your own shortcuts, and change the clock.",
          "Like it the way it was? Nothing changes until you change it.",
        ],
      },
      {
        heading: 'Notes and reminders',
        media: { src: 'media/reminders.gif', alt: 'Right-clicking a page to be reminded about it, writing a note with a link on the new tab page, then the reminder popping up and opening its page.' },
        items: [
          "Right-click a page and choose Remind me about this page. When it's time, Coffee pops up and can take you back to it.",
          "Don't want to wait? Click the reminder on the new tab page to go there early.",
          "Jot down quick notes on the new tab page. Paste a web address into one and it becomes a link. Turn notes on in Customize → Extras.",
          "Reminders need Coffee to be open. If you miss one, you'll see it the next time you open Coffee.",
        ],
      },
      {
        heading: 'Take screenshots',
        media: { src: 'media/screenshot.gif', alt: 'Dragging over part of a page, opening the save options, and saving the screenshot.' },
        items: [
          "Press Ctrl+Shift+S and drag over the part you want. You can also capture the whole page, even the part you'd have to scroll to.",
          "Copy it to paste somewhere else, or save it as a file. The small arrow beside Save lets you name it and choose where it goes.",
        ],
      },
      {
        heading: 'See it before you print',
        media: { src: 'media/print.gif', alt: 'The new print page: the preview changes as the layout is switched to sideways, and the page is saved as a PDF.' },
        items: [
          "Press Ctrl+P to see your pages before you print them, or save them as a PDF.",
        ],
      },
      {
        heading: 'Tidier downloads',
        media: { src: 'media/downloads.gif', alt: 'Choosing a folder for images in Settings, then browsing the downloads list by day and by type.' },
        items: [
          "Keep your files sorted. Send pictures to one folder and music to another, in Settings → Downloads → Folders by file type.",
          "Your downloads are now grouped by day, and you can search them by name or type.",
          "If a download fails, click Try again beside it.",
        ],
      },
      {
        heading: 'Shorter menus',
        media: { src: 'media/menus.gif', alt: 'Opening the shorter menu, unfolding More tools, then closing split view by right-clicking the page.' },
        items: [
          "Menus now show the things you use most. Click a row with a small arrow to see the rest.",
          "Using split view? Right-click the page to close it.",
          "Settings is tidier too. Long lists stay folded until you click them.",
        ],
      },
      {
        heading: 'A cleaner Glance',
        media: { src: 'media/glance.gif', alt: 'A link opens in a floating preview over the page, then closes again.' },
        items: [
          "Hold Alt and click a link to peek at it without leaving your page. Glance now has fewer buttons and always shows which site you're on.",
        ],
      },
      {
        heading: 'Tabs',
        items: [
          "Fixed: tabs could close by themselves if you use extensions.",
          "Fixed: some tabs went to sleep too soon. To keep a tab awake, right-click it and choose Keep active.",
          "You can move a tab without opening it.",
          "The speaker icon turns red when a tab is muted.",
        ],
      },
      {
        heading: 'Safer browsing',
        items: [
          "Coffee blocks pop-ups you didn't ask for, and lets you choose which sites can open them.",
          "Changed your mind about a site using your camera, location or pop-ups? See all your answers in Settings → Site permissions.",
          "Coffee asks before it removes an extension or clears your history, so one wrong click can't do it.",
          "Includes the latest security updates.",
        ],
      },
      {
        heading: 'Also fixed',
        items: [
          "Some sites got stuck on \"Verify you are human\". They should now let you in.",
          "Coffee looks for updates by itself, and now tries again sooner if you were offline. When you see Restart to update at the top, click it to get the new version.",
        ],
      },
    ],
  },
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
];
