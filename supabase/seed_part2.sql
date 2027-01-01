-- Synthetic demo data for Part 2: two quizzes and one longer lesson in the SQL course.
-- Run once, after seed.sql. It also works on a database that already had Part 1's data.
-- One block, because the Supabase CLI runs a file as a single statement.
do $seed$ begin

update public.lesson_contents lc set body_markdown = $md$A list of orders answers one question at a time. `GROUP BY` sorts the rows into groups, so one query can answer the same question for every city.

# One row for each group

`COUNT(*)` on its own counts every row. Add `GROUP BY`, and it counts the rows in each group instead:

```sql
SELECT city, COUNT(*) AS orders
FROM orders
GROUP BY city;
```

| city | orders |
|---|---|
| Accra | 2 |
| Busan | 1 |
| Lahore | 3 |

# Add a total for each group

You can ask for more than one summary. This adds the value of each city's orders:

```sql
SELECT city, COUNT(*) AS orders, SUM(total) AS value
FROM orders
GROUP BY city;
```

# What can go after SELECT

Every column you select must either be in `GROUP BY` or sit inside a summary such as `SUM`. A group has one city, but many order numbers, so the database can't pick one for you.$md$
from public.lessons l
join public.modules m on m.id = l.module_id
where lc.lesson_id = l.id and l.title = 'Group rows with GROUP BY'
  and m.course_id = 'c0000000-0000-4000-8000-000000000001';

insert into public.quizzes (module_id)
select id from public.modules
where course_id = 'c0000000-0000-4000-8000-000000000001'
  and title in ('Ask your first question', 'Summarise what you found');

insert into public.quiz_questions (quiz_id, prompt, options, correct_option, explanation)
select q.id, v.prompt, v.options, v.correct, v.explanation
from (values
  ('Ask your first question', 'What does one row in a customers table describe?',
    array['One customer', 'One fact about every customer', 'The whole table', 'One order'], 1,
    'Each row is one thing, and each column is one fact about it.'),
  ('Ask your first question', 'Which part of a query names the table?',
    array['`SELECT`', '`FROM`', '`WHERE`', '`LIMIT`'], 2, '`FROM` names the table. `SELECT` names the columns.'),
  ('Ask your first question', 'Which query returns only the names?',
    array['`SELECT * FROM customers;`', '`SELECT name FROM customers;`', '`SELECT customers FROM name;`', '`FROM name;`'], 2,
    'Name the column after `SELECT` and the table after `FROM`.'),
  ('Ask your first question', 'What does `WHERE` decide?',
    array['Which rows are returned', 'Which columns are returned', 'The order of the rows', 'The name of the table'], 1,
    '`WHERE` keeps only the rows that match its condition.'),
  ('Ask your first question', 'Which condition keeps only orders above 100?',
    array['`WHERE total > 100`', '`WHERE total < 100`', '`ORDER BY total`', '`LIMIT 100`'], 1, 'The condition is checked for each row.'),
  ('Ask your first question', 'How do you see the five largest orders?',
    array['`ORDER BY total DESC LIMIT 5`', '`LIMIT 5`', '`ORDER BY total LIMIT 5`', '`WHERE total = 5`'], 1,
    '`DESC` puts the largest first, and `LIMIT` keeps five.'),
  ('Ask your first question', 'What does `ORDER BY` change?',
    array['The order of the rows', 'The number of columns', 'The data in the table', 'Which rows match'], 1,
    'It sorts the answer. The table itself stays the same.'),
  ('Ask your first question', 'A table has 12 rows. How many can `LIMIT 20` return?',
    array['12', '20', '8', 'None'], 1, '`LIMIT` is a maximum, so you get all 12.'),

  ('Summarise what you found', E'The orders table has 40 rows. How many rows does this query return?\n\n`SELECT COUNT(*) FROM orders;`',
    array['1', '40', 'One for each city', 'None'], 1, '`COUNT(*)` gives one total for the whole table, so the result is a single row.'),
  ('Summarise what you found', 'Which query returns one row for each city?',
    array['`SELECT city FROM orders ORDER BY city;`', '`SELECT city, COUNT(*) FROM orders GROUP BY city;`', '`SELECT COUNT(city) FROM orders;`', '`SELECT * FROM orders WHERE city = ''Lahore'';`'], 2,
    '`GROUP BY city` makes one group, and one row, for each city.'),
  ('Summarise what you found', 'Three orders have totals of 10, 20 and 60. What does `AVG(total)` return?',
    array['20', '30', '60', '90'], 2, 'The totals add up to 90, and 90 divided by 3 orders is 30.'),
  ('Summarise what you found', 'Which clause keeps only the groups with more than 5 orders?',
    array['`WHERE COUNT(*) > 5`', '`ORDER BY COUNT(*)`', '`HAVING COUNT(*) > 5`', '`LIMIT 5`'], 3,
    '`WHERE` checks single rows before they are grouped. `HAVING` checks the groups.'),
  ('Summarise what you found', 'You select `city` and `SUM(total)`. Which column must be in `GROUP BY`?',
    array['`total`', '`city`', 'Both of them', 'Neither of them'], 2,
    '`city` is not inside a summary, so it has to be in `GROUP BY`. `total` is already inside `SUM`.'),
  ('Summarise what you found', 'What does `COUNT(*)` count when there is no `GROUP BY`?',
    array['Every row the query matches', 'Every column', 'Every table', 'Only rows with a total'], 1,
    'Without groups, all the matching rows are counted together.'),
  ('Summarise what you found', 'Which summary returns the largest value in a column?',
    array['`MAX`', '`SUM`', '`COUNT`', '`AVG`'], 1, '`MAX` returns the largest value and `MIN` the smallest.'),
  ('Summarise what you found', 'Two customers each placed three orders. How many rows does `GROUP BY customer_id` return?',
    array['2', '3', '6', '1'], 1, 'There is one row for each group, and there are two customers.'),
  ('Summarise what you found', 'In what order do `WHERE` and `GROUP BY` run?',
    array['`WHERE` first, then `GROUP BY`', '`GROUP BY` first, then `WHERE`', 'Both at once', 'In the order you write them'], 1,
    'Rows are filtered first. Only the rows that remain are grouped.'),
  ('Summarise what you found', 'Which query shows the average order value for each city?',
    array['`SELECT city, AVG(total) FROM orders GROUP BY city;`', '`SELECT AVG(city) FROM orders;`', '`SELECT city, total FROM orders;`', '`SELECT AVG(total) FROM orders;`'], 1,
    'Group by the city, then average the totals in each group.'),
  ('Summarise what you found', 'Can a query use both `WHERE` and `HAVING`?',
    array['Yes: one filters rows and the other filters groups', 'No, they do the same job', 'Only without `GROUP BY`', 'Only with `LIMIT`'], 1,
    '`WHERE` runs before grouping and `HAVING` runs after it.'),
  ('Summarise what you found', 'What does `SUM(total)` return when no rows match?',
    array['An empty value (`NULL`)', '0', '1', 'An error'], 1, 'With nothing to add up, the result is `NULL`, not zero.')
) as v (module, prompt, options, correct, explanation)
join public.modules m on m.title = v.module and m.course_id = 'c0000000-0000-4000-8000-000000000001'
join public.quizzes q on q.module_id = m.id;

update public.quizzes set is_published = true
where module_id in (select id from public.modules where course_id = 'c0000000-0000-4000-8000-000000000001');

end $seed$;
