-- ============================================================================
-- Seed Data for Jatin Kapoor Consultant Portfolio & Online Booking Platform
-- Note: All prices, testimonials, and profile placeholders are editable via Admin.
-- ============================================================================

-- 1. Default Availability Settings
INSERT INTO public.availability_settings (
  consultant_timezone,
  working_days,
  work_start_time,
  work_end_time,
  break_start_time,
  break_end_time,
  slot_interval_minutes,
  buffer_minutes,
  min_advance_hours,
  max_advance_days,
  available_durations,
  in_person_enabled
) VALUES (
  'America/Toronto',
  '{1, 2, 3, 4, 5}',
  '09:00:00',
  '17:00:00',
  '12:30:00',
  '13:30:00',
  30,
  15,
  24,
  60,
  '{30, 60, 90}',
  FALSE
) ON CONFLICT DO NOTHING;

-- 2. All 10 Configurable Consulting Services (CAD cents)
INSERT INTO public.services (
  slug, category, title, short_description, description, target_audience,
  problems_solved, duration_minutes, allowed_durations, price_cents, currency, is_active, display_order
) VALUES
(
  'business-consulting',
  'Business Consulting',
  'Business Consulting',
  'Structured operational clarity, revenue alignment, and sustainable business growth guidance.',
  'A focused consultation designed to examine your business model, operational bottlenecks, and growth priorities so you can make confident decisions with clear next steps.',
  'Business owners, founders, and team leads seeking operational structure and growth.',
  ARRAY['Operational bottlenecks', 'Revenue & margin clarity', 'Process optimization', 'Scaling readiness'],
  60, '{30, 60, 90}', 15000, 'CAD', TRUE, 1
),
(
  'strategy-consulting',
  'Strategy Consulting',
  'Strategy Consulting',
  'Actionable strategic planning, market positioning, and long-term roadmap design.',
  'Work through high-stakes strategic decisions, competitive positioning, and prioritization frameworks tailored to your goals and available resources.',
  'Executives, entrepreneurs, and decision-makers navigating key inflection points.',
  ARRAY['Strategic roadmap planning', 'Market positioning', 'Prioritization & trade-offs', 'Risk assessment'],
  60, '{30, 60, 90}', 20000, 'CAD', TRUE, 2
),
(
  'career-consulting',
  'Career Consulting',
  'Career Consulting',
  'Thoughtful career direction, transition planning, and positioning for your next role.',
  'Dedicated one-on-one guidance to clarify your career trajectory, evaluate opportunities, and build a practical action plan for transitions or advancement.',
  'Professionals, graduates, and career changers seeking clarity and momentum.',
  ARRAY['Career transition planning', 'Role & offer evaluation', 'Positioning & narrative', 'Long-term career roadmap'],
  60, '{30, 60, 90}', 10000, 'CAD', TRUE, 3
),
(
  'professional-development',
  'Professional Development',
  'Professional Development',
  'Leadership communication, stakeholder alignment, and workplace effectiveness.',
  'Build practical skills in executive communication, time management, and cross-functional leadership tailored to your current workplace challenges.',
  'Managers, specialists, and rising leaders looking to elevate their impact.',
  ARRAY['Leadership communication', 'Stakeholder management', 'Productivity systems', 'Decision-making confidence'],
  60, '{30, 60, 90}', 10000, 'CAD', TRUE, 4
),
(
  'personal-growth-consulting',
  'Personal Growth Consulting',
  'Personal Growth Consulting',
  'Goal clarity, habit architecture, and balanced personal-professional alignment.',
  'A supportive, structured session focused on clarifying personal priorities, overcoming decision fatigue, and building sustainable routines.',
  'Individuals seeking clarity, structure, and intentional personal progress.',
  ARRAY['Goal setting & accountability', 'Overcoming overwhelm', 'Habit & routine design', 'Work-life alignment'],
  45, '{30, 45, 60}', 8500, 'CAD', TRUE, 5
),
(
  'startup-consulting',
  'Startup Consulting',
  'Startup Consulting',
  'Idea validation, MVP scoping, and early-stage execution strategy.',
  'Turn early concepts into structured execution plans. Review value proposition, customer discovery, MVP scope, and go-to-market sequencing.',
  'Early-stage founders and builders preparing to launch or refine a venture.',
  ARRAY['Idea validation & positioning', 'MVP feature scoping', 'Go-to-market planning', 'Early execution priorities'],
  60, '{30, 60, 90}', 15000, 'CAD', TRUE, 6
),
(
  'technology-consulting',
  'Technology Consulting',
  'Technology Consulting',
  'Practical technology selection, architecture guidance, and systems alignment.',
  'Objective guidance on software architecture, build-vs-buy decisions, vendor evaluation, and aligning technical choices with business outcomes.',
  'Founders, product owners, and teams making key technology decisions.',
  ARRAY['Tech stack & vendor selection', 'System architecture review', 'Build vs. buy decisions', 'Technical roadmap clarity'],
  60, '{30, 60, 90}', 17500, 'CAD', TRUE, 7
),
(
  'digital-transformation-consulting',
  'Digital Transformation Consulting',
  'Digital Transformation Consulting',
  'Modernizing workflows, digital tooling adoption, and process automation.',
  'Assess manual workflows and fragmented tools to design a practical, phased modernization plan that your team can actually adopt.',
  'Growing organizations modernizing operations and digital workflows.',
  ARRAY['Workflow digitization', 'Tool consolidation', 'Automation opportunities', 'Change adoption planning'],
  60, '{30, 60, 90}', 17500, 'CAD', TRUE, 8
),
(
  'project-management-consulting',
  'Project Management Consulting',
  'Project Management Consulting',
  'Delivery frameworks, milestone planning, and getting stalled projects back on track.',
  'Diagnose delivery bottlenecks, establish clear milestones and accountability, and structure complex initiatives for predictable execution.',
  'Project leads, teams, and organizations managing complex deliverables.',
  ARRAY['Scope & timeline recovery', 'Milestone & risk planning', 'Cross-team coordination', 'Delivery governance'],
  60, '{30, 60, 90}', 12500, 'CAD', TRUE, 9
),
(
  'general-consultation',
  'General Consultation',
  'General Consultation',
  'An open, multi-domain discovery session for any question, challenge, or goal.',
  'Not sure which category fits best? Book a general consultation to discuss your situation openly and leave with a clear, structured path forward.',
  'Anyone seeking tailored multi-domain guidance or an initial discovery session.',
  ARRAY['Exploratory problem-solving', 'Multi-domain challenges', 'Second-opinion review', 'Next-step prioritization'],
  30, '{30, 60}', 5000, 'CAD', TRUE, 10
)
ON CONFLICT (slug) DO NOTHING;

-- 3. Sample Placeholder Testimonials (Clearly marked is_placeholder = TRUE)
INSERT INTO public.testimonials (
  client_name, client_role, company, quote, rating, is_placeholder, is_published, display_order
) VALUES
(
  'Sample Client A (Placeholder)',
  'Operations Lead',
  'Sample Organization',
  'Placeholder testimonial: Replace with verified client feedback from the Admin Dashboard once available.',
  5, TRUE, TRUE, 1
),
(
  'Sample Client B (Placeholder)',
  'Startup Founder',
  'Sample Venture',
  'Placeholder testimonial: Edit or remove this sample entry in Website Content Management.',
  5, TRUE, TRUE, 2
),
(
  'Sample Client C (Placeholder)',
  'Senior Professional',
  'Career Advisory Client',
  'Placeholder testimonial: Use the Admin Dashboard to publish real client stories.',
  5, TRUE, TRUE, 3
);

-- 4. Helpful Default FAQs
INSERT INTO public.faqs (question, answer, category, is_published, display_order) VALUES
(
  'How do online consultations work?',
  'Once you select your service, date, and time and complete checkout in CAD, your booking is confirmed automatically. You will receive a confirmation email with your booking reference and session details.',
  'Booking', TRUE, 1
),
(
  'What currency are prices listed in?',
  'All consultation rates are listed and processed in Canadian Dollars (CAD) via secure Stripe Checkout.',
  'Payments', TRUE, 2
),
(
  'What timezone are appointment times shown in?',
  'The booking calendar automatically detects your local timezone and lets you switch timezones if needed, while storing all appointments accurately in UTC.',
  'Scheduling', TRUE, 3
),
(
  'What should I include in "What would you like help with?"',
  'Share a brief overview of your current situation, the primary challenge you are facing, and what a successful outcome from our session would look like for you.',
  'Preparation', TRUE, 4
),
(
  'Can I reschedule or cancel my consultation?',
  'Please reach out via the Contact page with your booking reference number as early as possible if you need to reschedule or request a cancellation.',
  'Policy', TRUE, 5
);

-- 5. Editable Site Settings
INSERT INTO public.site_settings (setting_key, setting_value) VALUES
(
  'homepage',
  '{
    "brand_name": "Jatin Kapoor",
    "headline": "Clarity. Strategy. Growth. Your Goals, My Expertise.",
    "subheadline": "Multi-domain consulting for individuals, professionals, entrepreneurs, and businesses seeking structured guidance and measurable progress.",
    "cta_primary": "Book a Consultation",
    "cta_secondary": "Explore Services",
    "profile_image_placeholder_text": "Jatin Kapoor — Multi-Domain Consultant"
  }'::jsonb
),
(
  'about',
  '{
    "intro": "Jatin Kapoor provides structured, practical consulting across business, strategy, career, technology, and personal growth.",
    "background": "Placeholder: Add Jatin Kapoor''s verified professional background, domain experience, and career milestones through the Admin Dashboard.",
    "mission": "To deliver clear, actionable, and honest guidance that helps clients move from uncertainty to confident execution.",
    "vision": "To be a trusted multi-domain advisory partner for ambitious individuals and growing organizations.",
    "approach": "Every engagement begins with listening carefully to your context, identifying the core constraints, and designing a practical path forward.",
    "values": ["Clarity over complexity", "Practical execution", "Confidentiality & integrity", "Client-centered focus"],
    "achievements": [
      "Placeholder achievement 1 — Edit in Admin Dashboard",
      "Placeholder achievement 2 — Edit in Admin Dashboard",
      "Placeholder achievement 3 — Edit in Admin Dashboard"
    ]
  }'::jsonb
),
(
  'contact',
  '{
    "email": "consult@jatinkapoor.example",
    "phone": "+1 (416) 555-0100",
    "location": "Toronto, Ontario, Canada (Online Worldwide)",
    "office_hours": "Monday – Friday, 9:00 AM – 5:00 PM EST/EDT",
    "social_links": {
      "linkedin": "https://linkedin.com",
      "twitter": "https://x.com",
      "website": "https://jatinkapoor.example"
    }
  }'::jsonb
)
ON CONFLICT (setting_key) DO NOTHING;
