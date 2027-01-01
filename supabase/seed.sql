-- Synthetic demo data. Every person here is invented.
-- Seeded users have no password and use example.com addresses, so nobody can log
-- in as them. Sign up through the app to get a working account.
-- Run once, on a database that has the migrations and no other data.
-- One block, because the Supabase CLI runs a file as a single statement.
do $seed$ begin

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', p.id::uuid, 'authenticated', 'authenticated',
  p.email, '', now(), '{"provider":"email","providers":["email"]}',
  jsonb_build_object('role', p.role, 'display_name', p.name), '', '', '', '', now(), now()
from (
  values
    ('a0000000-0000-4000-8000-000000000001', 'nadia@example.com', 'instructor', 'Nadia Rehman'),
    ('a0000000-0000-4000-8000-000000000002', 'priya@example.com', 'instructor', 'Priya Nair'),
    ('a0000000-0000-4000-8000-000000000003', 'tomas@example.com', 'instructor', 'Tomás Herrera'),
    ('a0000000-0000-4000-8000-000000000004', 'leila@example.com', 'instructor', 'Leila Haddad'),
    ('a0000000-0000-4000-8000-000000000005', 'marisol@example.com', 'instructor', 'Marisol Vega')
  union all
  select 'b0000000-0000-4000-8000-' || lpad(n::text, 12, '0'),
    'learner' || n || '@example.com', 'learner', 'Sample Learner ' || n
  from generate_series(1, 63) as n
) as p (id, email, role, name);

update public.instructors i set headline = v.headline, bio = v.bio
from (values
  ('a0000000-0000-4000-8000-000000000001', 'Data analyst and workshop teacher',
   'I taught myself SQL while running the stockroom of a small shop. These lessons follow the order I wish I''d had.'),
  ('a0000000-0000-4000-8000-000000000002', 'Software developer',
   'I have broken many repositories and repaired most of them. I teach the habits that made Git feel safe.'),
  ('a0000000-0000-4000-8000-000000000003', 'Interface and type designer',
   'I design forms and reading pages for public services, where every reader has to be able to finish.'),
  ('a0000000-0000-4000-8000-000000000004', 'Freelance illustrator and bookkeeper',
   'I undercharged for four years. This is the spreadsheet and the script that fixed it.'),
  ('a0000000-0000-4000-8000-000000000005', 'Spanish tutor',
   'I teach adults who are starting from zero and want to speak in the first week.')
) as v (id, headline, bio)
where i.id = v.id::uuid;

insert into public.courses
  (id, instructor_id, category_slug, slug, title, summary, description, level, created_at)
values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'data',
   'practical-sql-for-curious-beginners', 'Practical SQL for Curious Beginners',
   'Ask real questions of a small shop database, one query at a time.',
   E'You''ll work with one small database from start to finish: a shop with customers, orders and products. Each lesson adds one idea to the last, so every query you write builds on one you already understand.\n\nYou need a computer and a free database tool. Lesson 1.1 helps you set it up. No programming experience is needed.',
   'beginner', now() - interval '1 day'),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'programming',
   'git-without-the-panic', 'Git Without the Panic',
   'Commit, branch and undo with confidence, and know what each command changes.',
   E'Most Git trouble comes from not knowing which of three places a command touches. This course names those places first, then teaches each command by what it changes.\n\nYou need Git installed and a folder you don''t mind experimenting in.',
   'beginner', now() - interval '2 days'),
  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'design',
   'type-that-reads-well', 'Type That Reads Well',
   'Choose sizes, spacing and fonts that make long text comfortable to read.',
   'Good reading text is mostly a handful of decisions about size, line length and spacing. You''ll make each one on a real page and compare before and after.',
   'beginner', now() - interval '3 days'),
  ('c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004', 'business',
   'price-your-freelance-work', 'Price Your Freelance Work',
   'Work out your costs, set a rate and write a quote you can defend.',
   'You''ll leave with three things: a yearly cost figure, a day rate that covers it, and a quote template with your own numbers in it.',
   'intermediate', now() - interval '4 days'),
  ('c0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005', 'languages',
   'everyday-spanish-for-complete-beginners', 'Everyday Spanish for Complete Beginners',
   'Greet people, order food and ask for directions in your first weeks.',
   'Each module is one everyday situation. Learn the phrases, say them out loud, then use them in a short conversation.',
   'beginner', now() - interval '5 days'),
  ('c0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000003', 'design',
   'designing-accessible-forms',
   'Designing Accessible Forms That People Can Actually Finish, on Any Screen and with Any Keyboard',
   'Labels, errors and focus order, tested with the tools people really use.',
   'You''ll take one difficult form and repair it step by step, checking each change with a keyboard and a screen reader.',
   'advanced', now() - interval '6 days'),
  ('c0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'data',
   'charts-that-tell-the-truth', 'Charts That Tell the Truth',
   'Read charts with a critical eye, then make ones that don''t mislead.',
   'You''ll look at charts from everyday news, find what they hide, and redraw them honestly.',
   'beginner', now()),
  ('c0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'data',
   'from-spreadsheets-to-a-real-database', 'From Spreadsheets to a Real Database',
   'Move a growing spreadsheet into a database without losing anything.', '',
   'beginner', now() - interval '7 days');

-- One line per lesson: course number, module title, lesson title, lesson text.
create temporary table seed_lessons (
  n integer generated always as identity, course integer, module text, title text, body text);

insert into seed_lessons (course, module, title, body) values
  (1, 'Ask your first question', 'What a database actually holds', 'A database holds tables. Each table is about one kind of thing, each row is one of those things, and each column is one fact about it.'),
  (1, 'Ask your first question', 'Select the columns you need', 'Name the columns you want after `SELECT` and the table after `FROM`. Asking for fewer columns makes the answer easier to read.'),
  (1, 'Ask your first question', 'Filter rows with WHERE', ''),
  (1, 'Ask your first question', 'Sort and limit results', '`ORDER BY` decides which rows come first and `LIMIT` decides how many you see. Together they answer "what are the top five?"'),
  (1, 'Summarise what you found', 'Count, sum and average', '`COUNT`, `SUM` and `AVG` turn many rows into one number. Before you trust the number, check which rows went into it.'),
  (1, 'Summarise what you found', 'Group rows with GROUP BY', '`GROUP BY` makes one pile of rows for each value, such as one pile per city, and then summarises each pile separately.'),
  (1, 'Summarise what you found', 'Filter groups with HAVING', '`WHERE` filters rows before they are grouped. `HAVING` filters the groups afterwards, so it can use a count or a sum.'),
  (1, 'Bring tables together', 'Match rows with INNER JOIN', 'An inner join pairs each order with its customer by matching their IDs. Rows without a partner are left out.'),
  (1, 'Bring tables together', 'Keep unmatched rows with LEFT JOIN', 'A left join keeps every row of the first table. Where there is no match, the other columns are empty.'),
  (1, 'Bring tables together', 'Answer a real question, start to finish', 'Which customers have not ordered this year? Write the question in words, choose the tables, join them, and then filter.'),

  (2, 'See what Git sees', 'Three places your work can be', 'Your files, the staging area and the commit history are separate places. Every Git command moves or compares something between them.'),
  (2, 'See what Git sees', 'Read git status slowly', '`git status` tells you which place each change is in, and usually suggests the next command. Read all of it before typing.'),
  (2, 'See what Git sees', 'Make a commit worth keeping', 'A useful commit does one thing and says why. If the message needs the word "and", consider making two commits.'),
  (2, 'Branch without fear', 'What a branch really is', 'A branch is a name that points at one commit. Creating one copies nothing, so it is quick and safe.'),
  (2, 'Branch without fear', 'Merge two lines of work', 'A merge joins two histories. If only one side changed a line, Git takes that change without asking.'),
  (2, 'Branch without fear', 'Resolve a conflict calmly', 'A conflict means both sides changed the same lines. Choose the text you want, delete the markers, then stage the file.'),
  (2, 'Undo on purpose', 'Undo a change you have not committed', '`git restore` replaces a file with its last committed version. The discarded edits cannot be recovered, so look at the diff first.'),
  (2, 'Undo on purpose', 'Undo a commit others have seen', '`git revert` adds a new commit that cancels an old one. History stays intact, so it is safe on a shared branch.'),
  (2, 'Undo on purpose', 'Find work you thought was lost', '`git reflog` lists where your branch has pointed recently. A commit that seems lost is often still there.'),
  (2, 'Work with other people', 'Fetch before you pull', '`git fetch` downloads new commits without touching your files. Look at them first, then decide how to combine them.'),
  (2, 'Work with other people', 'Prepare a pull request', 'Read your own diff before asking someone else to. Explain what changed, why, and how you checked it.'),

  (3, 'Set the size', 'Start from the body text', 'Choose the paragraph size first, because it is most of what people read. Every other size is judged against it.'),
  (3, 'Set the size', 'Build a small scale', 'Four or five sizes are enough for most pages. Make each step big enough to notice.'),
  (3, 'Set the size', 'Test at arm''s length', 'Hold your phone at the distance you normally use. If you lean in, the text is too small.'),
  (3, 'Give it room', 'Limit the line length', 'Aim for about 45 to 75 characters. On longer lines, the eye loses its place on the way back.'),
  (3, 'Give it room', 'Open up the lines', 'Longer lines need more space between them. Start near 1.5 times the text size and adjust by eye.'),
  (3, 'Give it room', 'Space paragraphs and headings', 'Put more space above a heading than below it, so it clearly belongs to the text that follows.'),
  (3, 'Choose the fonts', 'What makes a font readable', 'Look for open shapes and letters that are hard to confuse, such as capital I, lowercase l and the number 1.'),
  (3, 'Choose the fonts', 'Pair two fonts', 'Give each font one job, such as headings and body text. If both look almost the same, use only one.'),
  (3, 'Choose the fonts', 'Check the contrast', 'Normal text needs a contrast ratio of at least 4.5 to 1. Measure it, because eyes adapt and mislead you.'),

  (4, 'Know your numbers', 'List what a year costs you', 'Write down a year of living costs, equipment, software, insurance and tax. Your rate has to cover all of it.'),
  (4, 'Know your numbers', 'Count the days you can bill', 'Take away weekends, holidays, sick days and the time you spend finding work. What remains is smaller than it feels.'),
  (4, 'Know your numbers', 'Turn costs into a day rate', 'Divide your yearly costs by your billable days, then add a margin. This is the lowest rate you can sustain.'),
  (4, 'Write the quote', 'Describe the result first', 'Open with what the client will have at the end. The price makes sense only after the result does.'),
  (4, 'Write the quote', 'Say what is not included', 'List the limits, such as two rounds of changes. Clear edges prevent most arguments later.'),
  (4, 'Write the quote', 'Offer up to three options', 'Options move the question from "whether" to "which". Make each one something you would be happy to deliver.'),
  (4, 'Write the quote', 'Answer "that is too expensive"', 'Offer to reduce the work, not the rate. A discount for nothing says the first price was not real.'),

  (5, 'Say hello', 'Greetings for every hour', '*Buenos días* in the morning, *buenas tardes* after midday and *buenas noches* in the evening.'),
  (5, 'Say hello', 'Introduce yourself', 'Say *Me llamo* and your name. Reply to a new person with *Mucho gusto*.'),
  (5, 'Say hello', 'Ask how someone is', '*¿Cómo estás?* is for friends. *¿Cómo está?* is more formal.'),
  (5, 'Say hello', 'Say goodbye', '*Adiós* always works. *Hasta luego* means "see you later" and is very common.'),
  (5, 'Order food', 'Ask for a table', '*Una mesa para dos, por favor* means "a table for two, please". Change the number to suit.'),
  (5, 'Order food', 'Order politely', '*Quisiera* means "I would like". It is softer than *quiero*, which means "I want".'),
  (5, 'Order food', 'Explain what you cannot eat', '*No como carne* means "I don''t eat meat". *Soy alérgico a* or *soy alérgica a* introduces an allergy.'),
  (5, 'Order food', 'Ask for the bill', '*La cuenta, por favor.* In many places it will not come until you ask.'),
  (5, 'Find your way', 'Ask where something is', '*¿Dónde está la estación?* asks where the station is. Swap the last word for any place.'),
  (5, 'Find your way', 'Left, right and straight on', '*A la izquierda* is left, *a la derecha* is right, and *todo recto* is straight on.'),
  (5, 'Find your way', 'Near and far', '*Cerca* means near and *lejos* means far. *¿Está lejos?* is a useful question before you start walking.'),
  (5, 'Find your way', 'Take the bus', '*¿Este autobús va al centro?* asks whether this bus goes to the centre.'),
  (5, 'Count and pay', 'Numbers up to twenty', 'Learn one to fifteen by heart. From sixteen, the pattern *dieciséis*, *diecisiete* helps you.'),
  (5, 'Count and pay', 'Ask the price', '*¿Cuánto cuesta?* asks about one thing. *¿Cuánto cuestan?* asks about several.'),
  (5, 'Count and pay', 'Tell the time', '*Es la una* is one o''clock. For every other hour, use *son las*.'),
  (5, 'Count and pay', 'Pay in a shop', '*¿Puedo pagar con tarjeta?* asks whether you can pay by card.'),
  (5, 'Keep a conversation going', 'Say you do not understand', '*No entiendo* means "I don''t understand". *Más despacio, por favor* asks for slower speech.'),
  (5, 'Keep a conversation going', 'Talk about what you like', 'Use *me gusta* for one thing and *me gustan* for several.'),
  (5, 'Keep a conversation going', 'Ask a question back', '*¿Y tú?* returns any question to a friend, and keeps the conversation moving.'),
  (5, 'Keep a conversation going', 'Put it all together', 'Greet someone, order a coffee, ask the price and say goodbye. Say the whole conversation out loud.'),

  (6, 'Label everything', 'Give every field a visible label', 'Placeholder text disappears when people type. A label above the field stays there when they need it.'),
  (6, 'Label everything', 'Connect labels in code', 'Match the label''s `for` with the field''s `id`. Clicking the label should then focus the field.'),
  (6, 'Label everything', 'Group related choices', 'Put radio buttons in a `fieldset` with a `legend`, so the question is announced with its answers.'),
  (6, 'Label everything', 'Put hints where they help', 'Show the format before the mistake, not after. Link the hint with `aria-describedby`.'),
  (6, 'Write useful errors', 'Say what to do next', '"Enter a date after today" helps. "Invalid input" does not.'),
  (6, 'Write useful errors', 'Do not rely on colour', 'Add an icon and words to every error. Some readers will not see the red.'),
  (6, 'Write useful errors', 'Keep what people typed', 'Never empty a form because one field is wrong. Typing it again is where many people stop.'),
  (6, 'Write useful errors', 'Announce errors to screen readers', 'Set `aria-invalid`, link the message to its field, and move focus to the first problem.'),
  (6, 'Make the keyboard work', 'Follow the visual order', 'Focus should move the way the page reads. A positive `tabindex` almost always breaks this.'),
  (6, 'Make the keyboard work', 'Keep the focus visible', 'Never remove the outline without replacing it. People using a keyboard have no other pointer.'),
  (6, 'Make the keyboard work', 'Use native controls', 'A real `button` handles focus, Enter and Space for you. A clickable `div` handles none of them.'),
  (6, 'Test with real tools', 'Finish it without a mouse', 'Unplug the mouse and complete the form. Write down every moment you were unsure where you were.'),
  (6, 'Test with real tools', 'Listen to it', 'Turn on a screen reader and fill in the form without looking. Missing labels become obvious.'),
  (6, 'Test with real tools', 'Zoom to 400 percent', 'At high zoom, a page should become one column. Nothing should need sideways scrolling.'),

  (7, 'Read a chart critically', 'What a chart promises', 'A chart promises that bigger marks mean bigger numbers. Check that promise before you read the title.'),
  (7, 'Read a chart critically', 'Spot a broken axis', 'Bars that do not start at zero exaggerate small differences. Look at the lowest number on the axis first.'),
  (7, 'Read a chart critically', 'Colour that misleads', ''),
  (7, 'Choose the right chart', 'Compare amounts with bars', 'People judge length well, so bars suit comparisons. Sort them unless the order already has a meaning.'),
  (7, 'Choose the right chart', 'Show change over time with lines', 'A line suggests that values continue between points. Use it for time, not for separate categories.');

update seed_lessons set body = $md$A table of orders can hold thousands of rows. Most questions are about only some of them, and `WHERE` is how you say which ones.

# Start with a question

Which orders were worth more than 50? Write the condition after the table name:

```sql
SELECT order_id, customer, city, total
FROM orders
WHERE total > 50;
```

The database checks the condition against every row and returns only those where it's true:

| order_id | customer | city | total |
|---|---|---|---|
| 1042 | Imran Qureshi | Lahore | 64.00 |
| 1057 | Hannah Osei | Accra | 51.50 |
| 1063 | Joon Park | Busan | 88.25 |

# Combine two conditions

Use `AND` when both must be true, and `OR` when either one is enough.

```sql
SELECT order_id, customer, city, total FROM orders WHERE total > 50 AND city = 'Accra' ORDER BY total DESC;
```

Before you move on, predict how many rows that query returns from the table above. Then run it and check.$md$
where title = 'Filter rows with WHERE';

update seed_lessons set body = $md$# Colour carries meaning

Readers guess what a colour means before they read the legend. Red looks like a warning, and darker looks like more.

## Check three things

- Does darker always mean more?
- Does it still work in greyscale?
- Is every colour also labelled in words?

# Try it

Find a map in today's news and answer the three questions above.$md$
where title = 'Colour that misleads';

do $$
declare
  item record;
  current_course uuid;
  current_module uuid;
  current_title text := '';
  new_lesson uuid;
begin
  for item in select * from seed_lessons order by n loop
    if item.module <> current_title then
      current_course := ('c0000000-0000-4000-8000-' || lpad(item.course::text, 12, '0'))::uuid;
      insert into public.modules (course_id, title, is_published)
      values (current_course, item.module, item.module <> 'Choose the right chart')
      returning id into current_module;
      current_title := item.module;
    end if;
    insert into public.lessons (module_id, title, is_published)
    values (current_module, item.title,
      item.title not in ('Colour that misleads', 'Show change over time with lines'))
    returning id into new_lesson;
    update public.lesson_contents set body_markdown = item.body where lesson_id = new_lesson;
  end loop;

  -- A module with no lessons yet.
  insert into public.modules (course_id, title)
  values ('c0000000-0000-4000-8000-000000000007', 'Present with confidence');
end $$;

drop table seed_lessons;

update public.courses set is_published = true
where id in (select ('c0000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
             from generate_series(1, 6) as n);

-- The enrollments_count trigger turns these rows into the public counts.
insert into public.enrollments (learner_id, course_id)
select ('b0000000-0000-4000-8000-' || lpad(learner::text, 12, '0'))::uuid,
  ('c0000000-0000-4000-8000-' || lpad(c.course::text, 12, '0'))::uuid
from (values (1, 48), (2, 63), (3, 31), (4, 12), (5, 27)) as c (course, learners)
cross join lateral generate_series(1, c.learners) as learner;

end $seed$;
