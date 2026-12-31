const categories = [
  {
    name: "Desk",
    items: [
      {
        title: 'MacBook Pro (14", 2023)',
        description:
          "The M3 Max chip is amazing in Space Black. 36GB RAM and 1TB storage.",
        url: "https://amzn.to/3Sxm32c",
      },

      {
        title: "Benq EL2870U 28 4K Monitor",
        description: "I use 3 monitor setup. This is the primary one.",
        url: "https://amzn.to/4c5P0cl",
      },
      {
        title: "Dell P2722H 27 Monitor",
        description: "Two of these. And one in portrait mode.",
        url: "https://amzn.to/4dn8M4a",
      },
      {
        title: "Standing Desk",
        description:
          "6 feet Standing desk as most of my time is spent in Home Office.",
        url: "https://amzn.to/4d7XAst",
      },
      {
        title: "Sleep Company ErgoSmart Chair",
        description:
          "I sit 50% of day, so I might get a Herman Miller chair in future.",
        url: "https://amzn.to/3WJibO1",
      },
      {
        title: "Baseus Monitor Lights",
        description: "Great relief for eyes. Special for night time.",
        url: "https://amzn.to/4ds84CC",
      },
      {
        title: "Desk Mat",
        description: "Holds my mouse, keyboard, trackpad and phone.",
        url: "https://amzn.to/3LNZnH1",
      },
      {
        title: "Carpio - DeltaHub",
        description:
          "A dilema purchase for wrist support. Future self will thank me.",
        url: "https://amzn.to/4c4iIi0",
      },
    ],
  },
  {
    name: "Keyboard & Mouse",
    items: [
      {
        title: "LoFree Flow84",
        description:
          "The smoothest mechanical keyboard I have used. And I am loving it.",
        url: "https://www.lofree.co/products/lofree-flow-the-smoothest-mechanical-keyboard?variant=44741423169755",
      },
      {
        title: "RK Royal Kludge RK100",
        description:
          "My preferred wireless keyboard with a 96% compact layout. With customised switches and keycaps.",
        url: "https://amzn.to/3YttyLj",
      },
      {
        title: "Logitech MX Keys S",
        description: "Multipurpose keyboard with great customization.",
        url: "https://amzn.to/4c8FQfl",
      },
      {
        title: "Apple Magic Keyboard",
        description: "This is my backup keyboard.",
        url: "https://amzn.to/3Ytn1Ar",
      },
      {
        title: "Logitech MX Master 3",
        description:
          "Using an ergonomic mouse was a game changer based on the amount I use.",
        url: "https://amzn.to/3A8RtFK",
      },
      {
        title: "Apple Magic Trackpad",
        description:
          "I got hand of both Mouse and Trackpad setup and is great to work with.",
        url: "https://amzn.to/3Ahcq17",
      },
      {
        title: "Gateron Cap V2 Golden Brown",
        description:
          "Great switch with thongy sound. Only issue, its not see through.",
        url: "https://www.genesispc.in/products/gateron-cap-v2-golden-brown",
      },
      {
        title: "Skyloong River Themed Keycaps",
        description:
          "Didnot find the actual keycaps link. Added the closest one.",
        url: "https://www.genesispc.in/products/skyloong-boo-themed-keycaps",
      },
    ],
  },
  {
    name: "Investing & Finance",
    items: [
      {
        title: "UseMoney AI",
        description:
          "My main research platform, and the company I'm building. US and Indian companies and funds, in plain words, with sources.",
        url: "https://usemoney.ai",
      },
      {
        title: "Kite - Zerodha",
        description:
          "My favorite investing platform for stocks in the long term.",
        url: " https://zerodha.com/open-account?c=UN1836",
      },
      {
        title: "Coin - Zerodha",
        description:
          "My MF investing platform which consistent returns ~ 30% XIRR.",
        url: " https://zerodha.com/open-account?c=UN1836",
      },
      {
        title: "Fyers",
        description:
          "My favorite trading platform for stocks, FnO and indexes. Integrates with TradingView.",
        url: "https://signup.fyers.in/?utm-source=Customer-Referral&utm-medium=XS73016",
      },
      {
        title: "Vested",
        description: "US stock investing platform for diversification.",
        url: "https://refer.vestedfinance.com/SHDE79102",
      },
      {
        title: "Mochatrade",
        description:
          "My platform for US F&O. For now that means futures on US stocks.",
        url: "https://mochatrade.com",
      },
      {
        title: "BitBNS",
        // No link: it was a referral link
        description:
          "Not anymore. In my view this company is a fraud, and my money is locked in. As of December 2026 it has blocked my crypto withdrawals for more than 2 years, normal cash withdrawals for 2 years, and quick cash withdrawals for the past year.",
      },
      {
        title: "TradingView",
        description:
          "This is the best platform to analyse charts and add indicators. Because you can find all stocks, indexes, and crypto.",
        url: "https://in.tradingview.com/pricing/?share_your_love=pathtofire",
      },
    ],
  },
  {
    name: "Coding & Terminal",
    items: [
      {
        title: "Cursor AI",
        description:
          "Got my mind blown by the AI code editor. It is my goto for writing code. Ditched VSCode with Copilot for Cursor.",
        url: "https://www.cursor.com/",
      },
      {
        title: "VSCode",
        description:
          "After using Intellij for many years, I moved to VSCode once I moved to full-stack.",
        url: "https://code.visualstudio.com",
      },
      {
        title: "iTerm2",
        description:
          "This was my goto installation with multiple tabs and screen divisions. Customised with Bash.",
        url: "https://iterm2.com/",
      },
      {
        title: "Warp",
        description: "I absolutely love this since I started using.",
        url: "https://app.warp.dev/referral/VQXXXQ",
      },
    ],
  },
  {
    name: "Cursor - Plugins",
    items: [
      {
        title: "Andromeda",
        description: "Nice theme. Might try Dracula by Zeno Rocha.",
        url: "https://marketplace.visualstudio.com/items?itemName=EliverLara.andromeda",
      },
      {
        title: "Color Highlight",
        description: "Shows the colour directly in the code.",
        url: "https://marketplace.visualstudio.com/items?itemName=naumovs.color-highlight",
      },
      {
        title: "Import Cost",
        description:
          "Provides with the size of the package that you are importing.",
        url: "https://marketplace.visualstudio.com/items?itemName=wix.vscode-import-cost",
      },
      {
        title: "Tailwind CSS IntelliSense",
        description:
          "It enhanced the experience of working with Tailwind CSS. Specially helpful for who was scared of CSS.",
        url: "https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss",
      },
      {
        title: "Svg Preview",
        description: "Helpful for live editing the SVG files.",
        url: "https://marketplace.visualstudio.com/items?itemName=SimonSiefke.svg-preview",
      },
      {
        title: "Simple React Snippets",
        description:
          "Great shortcuts to speedup the coding. Collection of React snippets.",
        url: "https://marketplace.visualstudio.com/items?itemName=burkeholland.simple-react-snippets",
      },
      {
        title: "Prisma",
        description:
          "Syntax highlighter, linting and code completion for Prisma Schema files.",
        url: "https://marketplace.visualstudio.com/items?itemName=Prisma.prisma",
      },
      {
        title: "Prettier - Code formatter",
        description:
          "Code formater specially helpful if husky is not setup in repo.",
        url: "https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode",
      },
      {
        title: "Pretty TypeScript Errors",
        description: "Helps in reading TS error. Great for someone like me.",
        url: "https://marketplace.visualstudio.com/items?itemName=yoavbls.pretty-ts-errors",
      },
    ],
  },
  {
    name: "Apps",
    items: [
      {
        title: "Arc - Browser Company",
        description:
          "After using Chrome for 15+ years, I moved to Arc. Best for speed and privacy.",
        url: "https://arc.net/",
      },
      {
        title: "Canva",
        description: "The one app for all my image and logo creation.",
        url: "https://www.canva.com/",
      },
      {
        title: "Clippy",
        description: "A great tool for managing clipboard history.",
        url: "https://clipy-app.com/",
      },
      {
        title: "Da Vinci Resolve",
        description:
          "The best video editing software I have used. And its free.",
        url: "https://www.blackmagicdesign.com/products/davinciresolve",
      },
      {
        title: "ExcaliDraw",
        description:
          "A great tool for creating diagrams and wireframes. I use it for all my projects.",
        url: "https://excalidraw.com/",
      },
      {
        title: "Grammarly",
        description:
          "A must-have tool for non-native English speakers like me.",
        url: "https://grammarly.com/",
      },
      {
        title: "Linear",
        description: "A totally gorgeous issue tracker. Jira no more.",
        url: "https://linear.app/",
      },
      {
        title: "Notion",
        description: "My personal OS with all the notes from all my projects.",
        url: "https://www.notion.so/",
      },
      {
        title: "NordVPN",
        description:
          "Wonderful VPN app that I use to access content from other countries.",
        url: "https://refer-nordvpn.com/CnNmFRYtrzq",
      },
      {
        title: "Screen Studio",
        description:
          "The best tool for screen recording with AI for fast editing.",
        url: "https://screenstudio.app/",
      },
      {
        title: "CleanShot X",
        description:
          "The best tool for capturing screenshots and videos. Finally, a paid app that I use.",
        url: "https://cleanshot.com/",
      },
      {
        title: "Raycast",
        description:
          "My favorite Spotlight replacement. Recently started. Will provide more details soon.",
        url: "https://www.raycast.com/",
      },

      {
        title: "Rectangle",
        description:
          "A great tool for managing windows. I use it to manage my 3 monitors.",
        url: "https://rectangleapp.com/",
      },
    ],
  },
  {
    name: "Services",
    items: [
      {
        title: "Aceternity UI",
        description:
          "One of the best Framer UI components you can access for free.",
        url: "https://ui.aceternity.com/",
      },
      {
        title: "Algolia",
        description:
          "My first choice when adding search capabilities to any project.",
        url: "https://www.algolia.com",
      },

      {
        title: "AWS Cloud",
        description:
          "The best cloud service I have used. I use it for all my projects.",
        url: "https://aws.amazon.com/",
      },
      {
        title: "Clerk",
        description:
          "The best auth service I have used. I use it for all my side projects.",
        url: "https://clerk.com/",
      },
      {
        title: "Cloudflare",
        description:
          "The DNS service I use with all my domains. Amazing product.",
        url: "https://www.cloudflare.com",
      },
      {
        title: "Digital Ocean",
        description:
          "The best cloud hosting service I have used. Best for managed Databases like Redis, MongoDB, Kafka etc.",
        url: "https://www.digitalocean.com/",
      },
      {
        title: "Magic UI",
        description: "Another great UI components I have used.",
        url: "https://magicui.dev/",
      },
      {
        title: "MongoDB Atlas",
        description: "The best database service I have used.",
        url: "https://www.mongodb.com/",
      },
      {
        title: "PostHog",
        description: "The best analytics service I have used.",
        url: "https://posthog.com/",
      },
      {
        title: "Resend",
        description: "The new email API for developers.",
        url: "https://resend.com",
      },
      {
        title: "ShadCN/UI",
        description:
          "The best UI components I have used. It speeds up the development process.",
        url: "https://ui.shadcn.com/",
      },
      {
        title: "SquareSpace",
        description: "I buy and renew all my domains here.",
        url: "https://www.squarespace.com/",
      },
      {
        title: "Vercel",
        description:
          "Here is where I host all my websites. By far the best developer experience.",
        url: "https://vercel.com",
      },
    ],
  },

  {
    name: "Recording",
    items: [
      {
        title: "Logitech Brio 4K Webcam",
        description:
          "Awesome build quality and image. Giving best quality on Zoom calls and while screen recording with video.",
        url: "https://amzn.to/4cbDJHu",
      },
      {
        title: "iPhone 13 Pro Max",
        description: "The best use of iPhone and cost saving on a 4K camera.",
        url: "https://amzn.to/4fwGiXy",
      },
      {
        title: "Osaka Ring Light",
        description:
          "This gets the work done. Complements the other lights in the room.",
        url: "https://amzn.to/3yqBhz7",
      },
    ],
  },
  {
    name: "Audio",
    items: [
      {
        title: "MAONO AU-PM421",
        description:
          "Pretty flexible USB condenser microphone. Comes with an arm stand.",
        url: "https://amzn.to/3SzGLP0",
      },
      {
        title: "Apple AirPods Pro",
        description:
          "Quick connect and seamless switching between iPhone and Mac. Specially on the Go.",
        url: "https://amzn.to/3Ac0fD6",
      },
      {
        title: "JBL Live 660NC",
        description:
          "By far the best headphones I ever had. Premium quality, solid build.",
        url: "https://amzn.to/3YtVv5D",
      },
    ],
  },
];

export { categories };
