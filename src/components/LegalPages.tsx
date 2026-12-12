import React from 'react';
import { Link } from './Link';
import { WebsiteCustomizations } from './VisualEditor';

interface LegalPageProps {
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  customizations?: WebsiteCustomizations;
}

interface LegalSection {
  title: string;
  items: React.ReactNode[];
}

function AppleLegalLayout({
  title,
  lastUpdated,
  sections,
  footerNote,
}: {
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
  footerNote: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full bg-white text-[#1D1D1F] dark:bg-[#000000] dark:text-[#FFFFFF] font-[-apple-system,BlinkMacSystemFont,'SF_Pro_Text','Inter','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased">
      <main className="mx-auto max-w-[960px] px-5 sm:px-8 lg:px-10 pt-10 sm:pt-14 lg:pt-16 pb-20 sm:pb-28">
        {/* Centered Title Only — Clean Apple Header */}
        <header className="text-center pb-7 sm:pb-9 lg:pb-10 border-b border-black/10 dark:border-white/15">
          <h1 className="text-[22px] sm:text-[28px] lg:text-[34px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#FFFFFF]">
            {title}
          </h1>
          <p className="mt-1.5 text-[11px] sm:text-[12px] lg:text-[13px] font-normal tracking-[-0.005em] text-[#6E6E73] dark:text-[#A1A1A6]">
            Updated {lastUpdated}
          </p>
        </header>

        {/* Simple Titles + Short Numbered Points */}
        <div className="pt-7 sm:pt-10 space-y-6 sm:space-y-8 lg:space-y-9">
          {sections.map((section) => (
            <section key={section.title} className="space-y-2 sm:space-y-2.5">
              <h2 className="text-[13px] sm:text-[14.5px] lg:text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#FFFFFF]">
                {section.title}
              </h2>
              <ol className="space-y-1.5 sm:space-y-2 list-none pl-0">
                {section.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 sm:gap-2.5 text-[11.5px] sm:text-[13px] lg:text-[14px] font-normal leading-[1.6] sm:leading-[1.65] tracking-[-0.005em] text-[#424245] dark:text-[#EBEBF0]"
                  >
                    <span className="shrink-0 select-none text-[#6E6E73] dark:text-[#8E8E93] tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="min-w-0 flex-1">{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        {/* Minimal Footer Line */}
        <footer className="mt-10 sm:mt-14 pt-5 sm:pt-6 border-t border-black/10 dark:border-white/15 text-[11px] sm:text-[12px] lg:text-[13px] leading-[1.6] text-[#6E6E73] dark:text-[#8E8E93]">
          {footerNote}
        </footer>
      </main>
    </div>
  );
}

const linkClass =
  'underline underline-offset-2 text-[#1D1D1F] dark:text-[#FFFFFF] hover:opacity-75 transition-opacity';

export function PrivacyPage(_props: LegalPageProps) {
  const sections: LegalSection[] = [
    {
      title: 'Overview',
      items: [
        'This policy explains how Aidellex (https://aidellex.in) handles your information across our website and web app.',
        'By visiting or reading on Aidellex, you agree to the practices written here.',
        'This policy covers only online activity on Aidellex and not outside websites.',
      ],
    },
    {
      title: 'Data We Collect',
      items: [
        'Basic details you share directly, such as your name, email, and message when you contact us.',
        'Standard device details like browser type, screen size, language, and approximate region.',
        'General usage info like articles read, time spent, and site searches to improve speed and quality.',
        'We do not require login to read articles and never ask for bank or ID numbers.',
      ],
    },
    {
      title: 'Cookies',
      items: [
        'We use cookies and local storage to save your dark/light theme and keep pages fast.',
        'App storage also helps deliver quick offline caching and automatic updates.',
        'Ad and analytics partners may place their own cookies to measure views or show relevant ads.',
        'You can turn off or clear cookies anytime in your browser settings.',
      ],
    },
    {
      title: 'Analytics',
      items: [
        'We use Google Analytics to see which topics and articles help readers most.',
        'Analytics data is grouped and anonymous—it does not identify you by name.',
        <>
          You can opt out anytime using the{' '}
          <a
            href="https://tools.google.com/dlpage/gaoptout"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Google Analytics Opt-out Add-on
          </a>
          .
        </>,
      ],
    },
    {
      title: 'Advertising',
      items: [
        'Aidellex shows ads through Google AdSense and trusted ad networks to keep content free.',
        'Ad partners may use cookies to display ads based on your visits here and across other sites.',
        'Your IP address may be used by ad networks to prevent spam and follow local ad rules.',
        <>
          You can turn off personalized ads anytime in{' '}
          <a
            href="https://adssettings.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Google Ads Settings
          </a>
          .
        </>,
      ],
    },
    {
      title: 'Affiliate Links',
      items: [
        'Some product and smartphone articles include affiliate links through partners like Skimlinks.',
        'If you buy through these links, we may earn a small commission at zero extra cost to you.',
        'Affiliate links never change our honest reviews, ratings, or news coverage.',
      ],
    },
    {
      title: 'How We Use Data',
      items: [
        'Keep Aidellex fast, smooth, and reliable on both mobile and desktop devices.',
        'Publish better AI, tech, and smartphone articles based on reader interest.',
        'Reply to your questions, feedback, or support messages quickly.',
        'Block spam, bots, and security threats.',
      ],
    },
    {
      title: 'Data Safety',
      items: [
        'All connections to Aidellex are protected with HTTPS encryption.',
        'We never sell, rent, or trade your personal information to anyone.',
        'Support emails are kept only as long as needed to resolve your request.',
      ],
    },
    {
      title: 'Your Rights',
      items: [
        'You can ask to see, fix, or delete any personal information you sent us.',
        'You can opt out of personalized ads and cookies from your browser or ad settings.',
        'Email us anytime at usearningofficial@gmail.com and we will respond within 30 days.',
      ],
    },
    {
      title: 'Children',
      items: [
        'Aidellex does not knowingly collect personal data from children under 13.',
        'If a child has shared personal info with us, email us and we will delete it right away.',
      ],
    },
    {
      title: 'Updates',
      items: [
        'We may update this Privacy Policy whenever we add new features or rules change.',
        'The latest update date is always shown at the top of this page.',
      ],
    },
    {
      title: 'Contact',
      items: [
        <>
          Email privacy questions or deletion requests to{' '}
          <a href="mailto:usearningofficial@gmail.com" className={linkClass}>
            usearningofficial@gmail.com
          </a>
          .
        </>,
        <>
          You can also visit our{' '}
          <Link href="/contact" className={linkClass}>
            Contact page
          </Link>{' '}
          or read our{' '}
          <Link href="/terms" className={linkClass}>
            Terms &amp; Conditions
          </Link>
          .
        </>,
      ],
    },
  ];

  return (
    <AppleLegalLayout
      title="Privacy Policy"
      lastUpdated="December 2026"
      sections={sections}
      footerNote={
        <>
          Aidellex (https://aidellex.in). For privacy support, email{' '}
          <a href="mailto:usearningofficial@gmail.com" className={linkClass}>
            usearningofficial@gmail.com
          </a>
          .
        </>
      }
    />
  );
}

export function TermsPage(_props: LegalPageProps) {
  const sections: LegalSection[] = [
    {
      title: 'Using Aidellex',
      items: [
        'By using Aidellex (https://aidellex.in) on web or as an installed app, you agree to these terms.',
        'If you do not agree with these terms, please stop using the site.',
        'Continuing to use Aidellex after an update means you accept the updated terms.',
      ],
    },
    {
      title: 'Our Content',
      items: [
        'Aidellex shares tech news, AI guides, smartphone specs, and product reviews for general information.',
        'Tech prices, specs, and launch dates can change anytime after an article is published.',
        'Always verify final product details and prices on the official brand website before buying.',
      ],
    },
    {
      title: 'Copyright',
      items: [
        'All original articles, designs, and branding on Aidellex belong to Aidellex.',
        'Company names and product logos mentioned in articles belong to their respective owners.',
        'You may share links to our articles, but do not copy, scrape, or republish full posts without permission.',
      ],
    },
    {
      title: 'User Rules',
      items: [
        'Use Aidellex only for lawful personal reading and browsing.',
        'Do not run automated bots, scrape content, or try to harm or slow down the site.',
        'Do not send spam, abusive, or misleading messages through our contact forms.',
      ],
    },
    {
      title: 'Tech & Finance Note',
      items: [
        'Articles about online earning, tools, AI, or markets are strictly for learning and awareness.',
        'Nothing on Aidellex is financial, investment, legal, or career advice.',
        'Any decision you make based on our articles is completely your own responsibility.',
      ],
    },
    {
      title: 'Ads & Links',
      items: [
        'Aidellex displays third-party ads and affiliate links to support free content.',
        'Clicking an ad or external link takes you to another company’s website.',
        'We do not control external sites and are not responsible for their products, prices, or support.',
      ],
    },
    {
      title: 'App Updates',
      items: [
        'You can install Aidellex as a Progressive Web App (PWA) on mobile or desktop.',
        'When we publish new updates, the app may automatically refresh to load the latest version.',
      ],
    },
    {
      title: 'Liability',
      items: [
        'Aidellex is provided "as is" with no guarantee of zero errors or non-stop uptime.',
        'We are not liable for any direct or indirect loss caused by using or relying on site content.',
      ],
    },
    {
      title: 'Changes',
      items: [
        'We may update, add, or remove site features and articles anytime without prior notice.',
        'We may revise these terms as needed, with the newest date shown at the top of this page.',
      ],
    },
    {
      title: 'Governing Law',
      items: [
        'These terms follow the applicable laws of India.',
        'Any legal dispute related to Aidellex will be handled by the competent courts in India.',
      ],
    },
    {
      title: 'Contact',
      items: [
        <>
          For questions, corrections, or copyright requests, email{' '}
          <a href="mailto:usearningofficial@gmail.com" className={linkClass}>
            usearningofficial@gmail.com
          </a>
          .
        </>,
        <>
          You can also reach us on the{' '}
          <Link href="/contact" className={linkClass}>
            Contact page
          </Link>{' '}
          or view our{' '}
          <Link href="/privacy" className={linkClass}>
            Privacy Policy
          </Link>
          .
        </>,
      ],
    },
  ];

  return (
    <AppleLegalLayout
      title="Terms & Conditions"
      lastUpdated="December 2026"
      sections={sections}
      footerNote={
        <>
          Aidellex (https://aidellex.in). Read our{' '}
          <Link href="/privacy" className={linkClass}>
            Privacy Policy
          </Link>{' '}
          or contact{' '}
          <a href="mailto:usearningofficial@gmail.com" className={linkClass}>
            usearningofficial@gmail.com
          </a>
          .
        </>
      }
    />
  );
}
