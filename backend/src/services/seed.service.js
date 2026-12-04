const OrderPackage = require("../models/OrderPackage");
const BroadcastMessage = require("../models/BroadcastMessage");
const Article = require("../models/Article");
const User = require("../models/User");
const QuotaTransaction = require("../models/QuotaTransaction");
const PlatformSettings = require("../models/PlatformSettings");

const DEFAULT_INR_PACKAGES = [
  { amount: 35500, income: 2840, percent: 8, totalReturn: 38340, sortOrder: 1 },
  { amount: 3480, income: 348, percent: 10, totalReturn: 3828, sortOrder: 2 },
  { amount: 1780, income: 178, percent: 10, totalReturn: 1958, sortOrder: 3 },
  { amount: 560, income: 56, percent: 10, totalReturn: 616, sortOrder: 4 },
  { amount: 890, income: 89, percent: 10, totalReturn: 979, sortOrder: 5 },
  { amount: 12500, income: 1125, percent: 9, totalReturn: 13625, sortOrder: 6 },
];

const DEFAULT_MESSAGES = [
  {
    title: "System Maintenance Notice",
    tag: "System",
    iconType: "megaphone",
    publishedAt: new Date("2026-10-31T12:40:00Z"),
    content:
      "Our servers will undergo scheduled optimization on Sunday at 02:00 AM IST. All P2P matching channels and wallets will remain online without interruption.",
  },
  {
    title: "Welcome to Wallexo Exchange",
    tag: "Announcement",
    iconType: "sparkles",
    publishedAt: new Date("2026-10-31T12:40:00Z"),
    content:
      "Welcome to your upgraded Rupee & USDT trading portal! Complete your starter tasks to claim ₹60 instant bonus and enjoy 20% profit per USDT order.",
  },
];

const DEFAULT_ARTICLES = [
  {
    slug: "agent-recruitment",
    readTime: "2 min read",
    badge: "Agent Program",
    title: "Limited-time agent recruitment",
    description:
      "Become an official agent and earn up to 3-level commissions on network deposits.",
    bannerBg: "from-[#ff7a18] via-[#f97316] to-[#ea580c]",
    iconKey: "briefcase",
    sortOrder: 1,
    content: {
      heading: "Exclusive 3-Tier Agent Program",
      sections: [
        {
          title: "1. Three-Level Commission Structure",
          body: "As an official platform agent, you earn commissions from every valid deposit and buy order made by your referral network. Level 1 (direct) earns highest, followed by sub-referrals at Level 2 and Level 3.",
        },
        {
          title: "2. Real-Time Daily Settlement",
          body: "Commissions are credited automatically to your commission wallet upon trade completion. You can withdraw daily directly to your linked bank account.",
        },
        {
          title: "3. Agent Support & Guidance",
          body: "Each official agent is assigned a dedicated 1-on-1 account manager to assist with community growth, VIP promotional materials, and priority payment queues.",
        },
      ],
      tips: [
        "Share your unique QR code or link across Telegram and WhatsApp.",
        "Ensure your invitees complete their registration and add bank accounts.",
        "Check the Team tab daily to monitor commission earnings.",
      ],
    },
  },
  {
    slug: "invite-rewards",
    readTime: "3 min read",
    badge: "Referral Bonus",
    title: "Invite Rewards & Make Money With Friends",
    description:
      "Share your invite link, invite active members, and claim cumulative daily bonuses.",
    bannerBg: "from-amber-500 via-orange-500 to-rose-500",
    iconKey: "users",
    sortOrder: 2,
    content: {
      heading: "Maximize Referral Bonuses & Community Growth",
      sections: [
        {
          title: "1. Instant Registration Bonus",
          body: "When your friends register using your invite code, both you and your friend unlock eligible promotional rewards and daily bonus tasks.",
        },
        {
          title: "2. Cumulative Bonus Milestones",
          body: "Invite 3, 5, 10, or more active friends to unlock cumulative milestone reward pools with guaranteed daily interest allocations.",
        },
        {
          title: "3. Fast Social Sharing",
          body: "Use the built-in 1-click sharing to post your invite links on WhatsApp, Telegram, or Facebook directly from the Home or Team screen.",
        },
      ],
      tips: [
        "Help your friends understand how buying and receiving returns work.",
        "Track member statuses in the Team Details section.",
      ],
    },
  },
  {
    slug: "important-guidelines",
    readTime: "5 min read",
    badge: "Safety Rules",
    title: "Important Guidelines",
    description:
      "Read the rules carefully to avoid transaction delays and order issues.",
    bannerBg: "from-emerald-500 to-teal-600",
    iconKey: "shield-alert",
    sortOrder: 3,
    content: {
      heading: "Platform Rules, Safety & Security Standard",
      sections: [
        {
          title: "1. Verified Payment Names",
          body: "The bank account holder name must match your registered platform identification. Third-party transfers from unregistered bank accounts may result in verification holds.",
        },
        {
          title: "2. Do Not Share OTPs or PINs",
          body: "Platform administrators and customer support agents will never ask you for your login password, transaction PIN, or SMS OTP codes.",
        },
        {
          title: "3. Verify Before Clicking 'Received'",
          body: "When selling or completing P2P orders, always log in to your mobile banking application to confirm the balance received before confirming completion.",
        },
      ],
      tips: [
        "Ensure your mobile internet connection is stable during deposits.",
        "Save transaction reference numbers (UTR) for every order.",
      ],
    },
  },
  {
    slug: "solve-pending-orders",
    readTime: "4 min read",
    badge: "Troubleshooting",
    title: "How To Solve Pending Orders?",
    description:
      "Step-by-step instructions to troubleshoot and verify stuck deposits.",
    bannerBg: "from-slate-800 to-slate-900",
    iconKey: "pending-badge",
    sortOrder: 4,
    content: {
      heading: "Troubleshooting Deposits and Confirming Status",
      sections: [
        {
          title: "1. Check Banking UTR / Ref Number",
          body: "If your order status is showing 'Confirming', ensure you have submitted the exact 12-digit UTR reference number generated by your banking app.",
        },
        {
          title: "2. Wait for Network Confirmation",
          body: "Inter-bank IMPS transfers usually take between 1 to 5 minutes to settle on platform matching channels during peak banking hours.",
        },
        {
          title: "3. Contact 24/7 VIP Support",
          body: "If an order remains pending after 15 minutes, tap the Customer Support icon and upload your payment receipt screenshot. VIP support will manually audit and expedite credit.",
        },
      ],
      tips: [
        "Double check that the paid amount matches the exact order request.",
        "Never cancel an order if money has already been deducted from your bank.",
      ],
    },
  },
];

const seedInitialData = async () => {
  await PlatformSettings.getSingleton();

  const [pkgCount, msgCount, articleCount, adminExists] = await Promise.all([
    OrderPackage.countDocuments(),
    BroadcastMessage.countDocuments(),
    Article.countDocuments(),
    User.exists({ role: "admin" }),
  ]);

  if (pkgCount === 0) {
    await OrderPackage.insertMany(DEFAULT_INR_PACKAGES);
    console.log("[Seed] Seeded default INR order packages");
  }

  if (msgCount === 0) {
    await BroadcastMessage.insertMany(DEFAULT_MESSAGES);
    console.log("[Seed] Seeded default broadcast messages");
  }

  if (articleCount === 0) {
    await Article.insertMany(DEFAULT_ARTICLES);
    console.log("[Seed] Seeded default Learn & Earn articles");
  }

  if (!adminExists) {
    const admin = await User.create({
      uid: "WX8261387",
      username: "WX8261387",
      mobileNumber: "9999999999",
      password: "AdminPassword123",
      role: "admin",
      isVerified: true,
      isVip: true,
      inviteCode: "tp3340vnxr",
    });

    await QuotaTransaction.create({
      user: admin._id,
      title: "Registration Bonus Init",
      category: "registration",
      type: "credit",
      amount: 0,
      currency: "INR",
      balanceAfter: 0,
    });
    console.log("[Seed] Seeded platform admin & root invite account (tp3340vnxr)");
  }
};

module.exports = { seedInitialData };
