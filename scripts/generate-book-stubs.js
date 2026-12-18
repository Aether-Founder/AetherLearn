/**
 * Generates metadata-only book.json stubs for famous books.
 * Each book gets: id, slug, title, author, description, topic, languages,
 * formats, readingTime, cover, collections, chapters: [] (content TBD).
 *
 * Usage: node scripts/generate-book-stubs.js
 * Safe to re-run — skips slugs that already exist.
 */
const fs = require('fs');
const path = require('path');

const BOOKS_DIR = path.join(__dirname, '..', 'content', 'books');

// [slug, title, author, topic, description, collections[]]
const BOOKS = [
  // ---------- Fiction / classics ----------
  ['to-kill-a-mockingbird', 'To Kill a Mockingbird', 'Harper Lee', 'fiction', 'A novel about racial injustice in the American South, seen through the eyes of young Scout Finch and her lawyer father Atticus.', ['fiction', 'classics']],
  ['nineteen-eighty-four', '1984', 'George Orwell', 'fiction', 'A dystopian novel about totalitarian surveillance, thought control, and one man\'s struggle to remain human in a world without privacy.', ['fiction', 'classics']],
  ['brave-new-world', 'Brave New World', 'Aldous Huxley', 'fiction', 'A dystopian vision of a genetically engineered society drugged into contentment — a chilling counterpoint to Orwell\'s 1984.', ['fiction', 'classics']],
  ['the-great-gatsby', 'The Great Gatsby', 'F. Scott Fitzgerald', 'fiction', 'The story of Jay Gatsby\'s obsessive pursuit of the American Dream and lost love, told by his neighbor Nick Carraway.', ['fiction', 'classics']],
  ['lord-of-the-flies', 'Lord of the Flies', 'William Golding', 'fiction', 'A group of British schoolboys stranded on an island descend into savagery — a brutal study of human nature.', ['fiction', 'classics']],
  ['the-catcher-in-the-rye', 'The Catcher in the Rye', 'J.D. Salinger', 'fiction', 'The iconic coming-of-age novel about Holden Caulfield\'s alienation and search for authenticity in post-war America.', ['fiction', 'classics']],
  ['crime-and-punishment', 'Crime and Punishment', 'Fyodor Dostoevsky', 'fiction', 'A psychological masterpiece about a poor student who murders a pawnbroker and is destroyed by guilt.', ['fiction', 'classics']],
  ['war-and-peace', 'War and Peace', 'Leo Tolstoy', 'fiction', 'An epic sweeping novel of Russian society during Napoleon\'s invasion — love, war, and the meaning of history.', ['fiction', 'classics']],
  ['pride-and-prejudice', 'Pride and Prejudice', 'Jane Austen', 'fiction', 'The beloved comedy of manners about Elizabeth Bennet and Mr. Darcy — wit, social class, and the battle of first impressions.', ['fiction', 'classics']],
  ['jane-eyre', 'Jane Eyre', 'Charlotte Brontë', 'fiction', 'A governess\'s journey from hardship to self-respect, love, and moral independence in Victorian England.', ['fiction', 'classics']],
  ['wuthering-heights', 'Wuthering Heights', 'Emily Brontë', 'fiction', 'A tempestuous tale of passion, revenge, and the moorland ghosts of Heathcliff and Catherine Earnshaw.', ['fiction', 'classics']],
  ['moby-dick', 'Moby-Dick', 'Herman Melville', 'fiction', 'Captain Ahab\'s obsessive quest for the white whale — an encyclopedic epic of obsession, nature, and the sea.', ['fiction', 'classics']],
  ['frankenstein', 'Frankenstein', 'Mary Shelley', 'fiction', 'The original science-fiction novel: Victor Frankenstein creates a monster and must confront the consequences of playing God.', ['fiction', 'classics']],
  ['dracula', 'Dracula', 'Bram Stoker', 'fiction', 'The vampire novel that created the genre — Count Dracula\'s invasion of Victorian England through letters and diaries.', ['fiction', 'classics']],
  ['don-quixote', 'Don Quixote', 'Miguel de Cervantes', 'fiction', 'The first modern novel: a deluded gentleman tilts at windmills in pursuit of chivalric ideals.', ['fiction', 'classics']],
  ['the-little-prince', 'The Little Prince', 'Antoine de Saint-Exupéry', 'fiction', 'A philosophical fable about a young prince traveling between planets in search of meaning — beloved by children and adults alike.', ['fiction', 'classics']],
  ['the-alchemist', 'The Alchemist', 'Paulo Coelho', 'fiction', 'The parable of Santiago, a shepherd who follows his dreams to a hidden treasure — a meditation on destiny and listening to your heart.', ['fiction', 'self-improvement']],
  ['the-hobbit', 'The Hobbit', 'J.R.R. Tolkien', 'fiction', 'Bilbo Baggins\' reluctant adventure with dwarves and a dragon — the prelude to The Lord of the Rings.', ['fiction', 'classics']],
  ['the-lord-of-the-rings', 'The Lord of the Rings', 'J.R.R. Tolkien', 'fiction', 'The epic trilogy following Frodo\'s quest to destroy the One Ring — the foundation of modern fantasy.', ['fiction', 'classics']],
  ['harry-potter-and-the-sorcerers-stone', 'Harry Potter and the Philosopher\'s Stone', 'J.K. Rowling', 'fiction', 'The first Harry Potter novel: an orphaned boy discovers he is a wizard and enters a hidden magical world.', ['fiction', 'classics']],
  ['harry-potter-and-the-chamber-of-secrets', 'Harry Potter and the Chamber of Secrets', 'J.K. Rowling', 'fiction', 'Harry\'s second year at Hogwarts: a dark presence haunts the school and an ancient evil stirs beneath its walls.', ['fiction', 'classics']],
  ['game-of-thrones', 'A Song of Ice and Fire: A Game of Thrones', 'George R.R. Martin', 'fiction', 'The first book of the series adapted into HBO\'s Game of Thrones — a brutal saga of thrones, betrayal, and survival in Westeros.', ['fiction', 'classics']],
  ['dune', 'Dune', 'Frank Herbert', 'fiction', 'Paul Atreides\' rise on the desert planet Arrakis, home to the spice melange that powers the universe.', ['fiction', 'classics']],
  ['foundation', 'Foundation', 'Isaac Asimov', 'fiction', 'A psychohistorian\'s plan to preserve civilization through the fall of a galactic empire — a cornerstone of science fiction.', ['fiction', 'classics']],
  ['enders-game', 'Ender\'s Game', 'Orson Scott Card', 'fiction', 'Child genius Ender Wiggin is trained to command humanity\'s fleet in a brutal war against alien buggers.', ['fiction', 'classics']],
  ['ready-player-one', 'Ready Player One', 'Ernest Cline', 'fiction', 'In a dystopian future, everyone escapes into the OASIS virtual world — and a contest for a fortune begins.', ['fiction', 'classics']],
  ['the-hunger-games', 'The Hunger Games', 'Suzanne Collins', 'fiction', 'Katniss Everdeen is forced into a televised fight to the death — the dystopian novel that launched a generation of YA readers.', ['fiction', 'classics']],
  ['the-fault-in-our-stars', 'The Fault in Our Stars', 'John Green', 'fiction', 'Two teenagers with cancer fall in love — a tearjerker about love, mortality, and making every moment count.', ['fiction', 'classics']],
  ['the-da-vinci-code', 'The Da Vinci Code', 'Dan Brown', 'fiction', 'Robert Langdon races to solve a murder that reveals secrets about Jesus and the Catholic Church.', ['fiction', 'classics']],
  ['the-shining', 'The Shining', 'Stephen King', 'fiction', 'The Overlook Hotel\'s winter caretaker slowly descends into madness — King\'s definitive horror masterpiece.', ['fiction', 'classics']],
  ['it', 'It', 'Stephen King', 'fiction', 'Pennywise the Dancing Clown terrorizes Derry, Maine — a sprawling horror epic about childhood fears.', ['fiction', 'classics']],
  ['the-green-mile', 'The Green Mile', 'Stephen King', 'fiction', 'A death row guard forms an unlikely bond with a gentle giant of a prisoner — six novellas about miracles and mortality.', ['fiction', 'classics']],
  ['outlander', 'Outlander', 'Diana Gabaldon', 'fiction', 'A nurse is transported from 1945 to 1743 Scotland — romance, time travel, and epic historical saga.', ['fiction', 'classics']],
  ['twilight', 'Twilight', 'Stephenie Meyer', 'fiction', 'A human girl falls for a vampire in modern-day Forks — the novel that launched the paranormal romance boom.', ['fiction', 'classics']],
  ['fifty-shades-of-grey', 'Fifty Shades of Grey', 'E.L. James', 'fiction', 'Anna Steele enters a controlling relationship with billionaire Christian Grey — the phenomenon that defined a genre.', ['fiction', 'classics']],
  ['one-hundred-years-of-solitude', 'One Hundred Years of Solitude', 'Gabriel García Márquez', 'fiction', 'The Buendía family\'s seven generations in the town of Macondo — the founding masterpiece of magical realism.', ['fiction', 'classics']],
  ['things-fall-apart', 'Things Fall Apart', 'Chinua Achebe', 'fiction', 'The definitive African novel about Okonkwo, a wrestling champion whose world is destroyed by colonialism.', ['fiction', 'classics']],
  ['americanah', 'Americanah', 'Chimamada Ngozi Adichie', 'fiction', 'Ifemelu leaves Nigeria for America and returns years later — a sharp, moving novel about race, identity, and belonging.', ['fiction', 'classics']],
  ['the-road', 'The Road', 'Cormac McCarthy', 'fiction', 'A father and son walk a burned America in search of safety — a devastating minimalist novel about love and survival.', ['fiction', 'classics']],
  ['blood-meridian', 'Blood Meridian', 'Cormac McCarthy', 'fiction', 'The Kid joins the Glanton gang of scalp hunters on the Texas-Mexico border — a violent, philosophical Western epic.', ['fiction', 'classics']],
  ['the-stranger', 'The Stranger', 'Albert Camus', 'fiction', 'Meursault shoots an Arab on a beach and is condemned less for the crime than for his emotional detachment — existentialism\'s defining novel.', ['fiction', 'classics']],
  ['the-trial', 'The Trial', 'Franz Kafka', 'fiction', 'Josef K. is arrested and prosecuted by an inaccessible authority he never understands — the ultimate nightmare of bureaucracy.', ['fiction', 'classics']],
  ['slaughterhouse-five', 'Slaughterhouse-Five', 'Kurt Vonnegut', 'fiction', 'Billy Pilgrim becomes unstuck in time during the firebombing of Dresden — a satirical masterpiece about war and free will.', ['fiction', 'classics']],
  ['catch-22', 'Catch-22', 'Joseph Heller', 'fiction', 'A bomber squadron in WWII caught in the paradox that keeps them flying — the novel that named a universal absurdity.', ['fiction', 'classics']],
  ['the-count-of-monte-cristo', 'The Count of Monte Cristo', 'Alexandre Dumas', 'fiction', 'A wrongly imprisoned sailor escapes, finds treasure, and plots an elaborate revenge on those who destroyed him.', ['fiction', 'classics']],
  ['les-miserables', 'Les Misérables', 'Victor Hugo', 'fiction', 'Jean Valjean\'s redemption in post-revolutionary France — an epic of justice, love, and the human spirit.', ['fiction', 'classics']],
  ['great-expectations', 'Great Expectations', 'Charles Dickens', 'fiction', 'Pip\'s journey from poor orphan to gentleman — a coming-of-age novel about ambition, class, and true worth.', ['fiction', 'classics']],
  ['a-tale-of-two-cities', 'A Tale of Two Cities', 'Charles Dickens', 'fiction', 'Paris and London during the French Revolution — famous for its opening line and its meditation on sacrifice.', ['fiction', 'classics']],
  ['the-picture-of-dorian-gray', 'The Picture of Dorian Gray', 'Oscar Wilde', 'fiction', 'A beautiful young man sells his soul so his portrait ages instead — Wilde\'s gothic fable about beauty, corruption, and art.', ['fiction', 'classics']],
  ['the-wonderful-wizard-of-oz', 'The Wonderful Wizard of Oz', 'L. Frank Baum', 'fiction', 'Dorothy and her dog Toto are swept to Oz — the classic children\'s fantasy behind the famous film.', ['fiction', 'classics']],
  ['the-lion-the-witch-and-the-wardrobe', 'The Lion, the Witch and the Wardrobe', 'C.S. Lewis', 'fiction', 'Four children enter Narnia through a wardrobe and join the battle against the White Witch — the first Narnia book.', ['fiction', 'classics']],
  ['the-hitchhikers-guide-to-the-galaxy', 'The Hitchhiker\'s Guide to the Galaxy', 'Douglas Adams', 'fiction', 'Arthur Dent hitches a ride across the galaxy after Earth is demolished — the funniest sci-fi novel ever written.', ['fiction', 'classics']],
  ['the-name-of-the-rose', 'The Name of the Rose', 'Umberto Eco', 'fiction', 'A murder mystery in a medieval monastery where a labyrinthine library hides dangerous secrets.', ['fiction', 'classics']],
  ['the-book-thief', 'The Book Thief', 'Markus Zusak', 'fiction', 'Death narrates the story of Liesel, a girl who steals books in Nazi Germany — a devastating meditation on words and survival.', ['fiction', 'classics']],
  ['life-of-pi', 'Life of Pi', 'Yann Martel', 'fiction', 'Pi Patel survives a shipwreck on a lifeboat with a Bengal tiger — a novel about faith, storytelling, and what we choose to believe.', ['fiction', 'classics']],
  ['the-kite-runner', 'The Kite Runner', 'Khaled Hosseini', 'fiction', 'A Kabul boy\'s betrayal and lifelong quest for redemption — a sweeping novel about friendship, guilt, and Afghanistan.', ['fiction', 'classics']],
  ['the-song-of-achilles', 'The Song of Achilles', 'Madeline Miller', 'fiction', 'The Iliad retold through the love between Achilles and Patroclus — a lyrical, devastating reimagining of the Trojan War.', ['fiction', 'classics']],
  ['circe', 'Circe', 'Madeline Miller', 'fiction', 'The witch of Aiaia, daughter of the sun god, exiled to a lonely island — a feminist reimagining of Greek mythology.', ['fiction', 'classics']],
  ['normal-people', 'Normal People', 'Sally Rooney', 'fiction', 'Connell and Marianne\'s on-again-off-again relationship from school to college — a piercing novel about intimacy and class.', ['fiction', 'classics']],
  ['the-remains-of-the-day', 'The Remains of the Day', 'Kazuo Ishiguro', 'fiction', 'A butler reflects on decades of service to a Nazi-sympathizing lord — a quietly devastating novel about dignity and regret.', ['fiction', 'classics']],
  ['never-let-me-go', 'Never Let Me Go', 'Kazuo Ishiguro', 'fiction', 'Students at a special school gradually learn their true purpose — a haunting dystopian novel about mortality and what makes us human.', ['fiction', 'classics']],
  ['watchmen', 'Watchmen', 'Alan Moore', 'fiction', 'Masked vigilantes confront a god-like being in an alternate Cold War America — the graphic novel that redefined comics.', ['fiction', 'classics']],
  ['snow-crash', 'Snow Crash', 'Neal Stephenson', 'fiction', 'Hiro Protagonist navigates a corporate-dominated metaverse — the novel that predicted the metaverse decades early.', ['fiction', 'classics']],
  ['the-martian', 'The Martian', 'Andy Weir', 'fiction', 'Stranded on Mars, astronaut Mark Watney must science his way home — a thriller beloved by engineers and readers alike.', ['fiction', 'classics']],

  // ---------- Biography / memoir ----------
  ['becoming', 'Becoming', 'Michelle Obama', 'biography', 'The former First Lady\'s memoir — from the South Side of Chicago to the White House and beyond.', ['biography', 'essential']],
  ['educated', 'Educated', 'Tara Westover', 'biography', 'Raised by survivalists off the grid with no schooling, Tara Westover earns a PhD — a memoir about the transformative power of education.', ['biography', 'essential']],
  ['wild', 'Wild', 'Cheryl Strayed', 'biography', 'After losing everything, Cheryl hikes the Pacific Crest Trail alone — a raw memoir about grief, healing, and self-reinvention.', ['biography', 'self-improvement']],
  ['night', 'Night', 'Elie Wiesel', 'biography', 'A Holocaust memoir of survival at Auschwitz and Buchenwald — one of the most important eyewitness accounts of the 20th century.', ['biography', 'essential']],
  ['long-walk-to-freedom', 'Long Walk to Freedom', 'Nelson Mandela', 'biography', 'Mandela\'s autobiography — from village boy to prisoner on Robben Island to president of South Africa.', ['biography', 'essential']],
  ['i-am-malala', 'I Am Malala', 'Malala Yousafzai', 'biography', 'The youngest Nobel laureate\'s story — a Pakistani schoolgirl\'s fight for girls\' education and survival after a Taliban attack.', ['biography', 'essential']],
  ['elon-musk', 'Elon Musk', 'Walter Isaacson', 'biography', 'The definitive biography of the world\'s most influential entrepreneur — based on unprecedented access to Musk himself.', ['biography', 'business', 'essential']],
  ['jeff-bezos', 'Jeff Bezos', 'Walter Isaacson', 'biography', 'The Amazon founder\'s story — relentless experimentation, long-term thinking, and the making of the everything store.', ['biography', 'business', 'essential']],
  ['a-promised-land', 'A Promised Land', 'Barack Obama', 'biography', 'The 44th president\'s memoir of his first term — the audacity of hope tested by reality.', ['biography', 'essential']],
  ['greenlights', 'Greenlights', 'Matthew McConaughey', 'biography', 'The Oscar winner\'s unconventional memoir — wild rides, hard lessons, and the art of saying yes to life.', ['biography', 'self-improvement']],
  ['born-a-crime', 'Born a Crime', 'Trevor Noah', 'biography', 'The Daily Show host\'s hilarious, moving memoir of growing up mixed-race in apartheid South Africa.', ['biography', 'self-improvement']],
  ['eat-pray-love', 'Eat, Pray, Love', 'Elizabeth Gilbert', 'biography', 'A woman\'s year-long journey through Italy, India, and Indonesia after a painful divorce — part memoir, part self-discovery.', ['biography', 'self-improvement']],
  ['hidden-figures', 'Hidden Figures', 'Margot Lee Shetterly', 'biography', 'The true story of the Black women mathematicians whose calculations launched America into space.', ['biography', 'science', 'essential']],
  ['first-man', 'First Man', 'James Hansen', 'biography', 'The definitive biography of Neil Armstrong — the quiet, driven engineer behind the moon landing.', ['biography', 'science']],
  ['into-the-wild', 'Into the Wild', 'Jon Krakauer', 'biography', 'Christopher McCandless abandons society for the Alaskan wilderness — a story of idealism, survival, and the search for meaning.', ['biography', 'self-improvement']],
  ['tracks', 'Tracks', 'Robyn Davidson', 'biography', 'A woman crosses the Australian desert alone with camels — an epic memoir of solitude and resilience.', ['biography', 'self-improvement']],
  ['the-woman-in-me', 'The Woman in Me', 'Meghan Markle', 'biography', 'The Duchess of Sussex\'s memoir about identity, fame, and the costs of royal life.', ['biography']],

  // ---------- Business / self-improvement ----------
  ['zero-to-one', 'Zero to One', 'Peter Thiel', 'business', 'Thiel\'s lectures on startups: why creating something new beats copying, and how to build monopoly businesses.', ['business', 'essential']],
  ['good-to-great', 'Good to Great', 'Jim Collins', 'business', 'The research-backed study of why some companies transcend mediocrity — the Hedgehog Concept and Level 5 leadership.', ['business', 'essential']],
  ['the-goal', 'The Goal', 'Eliyahu M. Goldratt', 'business', 'A plant manager learns the Theory of Constraints through a life-or-death race — the business novel that changed manufacturing.', ['business', 'essential']],
  ['the-mom-test', 'The Mom Test', 'Rob Fitzpatrick', 'business', 'How to talk to customers without being lied to — the essential guide to customer development conversations.', ['business']],
  ['hooked', 'Hooked', 'Nir Eyal', 'business', 'The Hook Model for building habit-forming products — trigger, action, variable reward, investment.', ['business', 'productivity']],
  ['influence', 'Influence', 'Robert Cialdini', 'psychology', 'The psychology of persuasion — the six principles of why people say yes, from a leading behavioral scientist.', ['psychology', 'business']],
  ['thinking-in-systems', 'Thinking in Systems', 'Donella H. Meadows', 'science', 'A concise introduction to systems thinking — stocks, flows, feedback loops, and why systems behave the way they do.', ['science', 'self-improvement']],
  ['the-intelligent-investor', 'The Intelligent Investor', 'Benjamin Graham', 'finance', 'The bible of value investing — margin of safety, Mr. Market, and the temperament required to beat the market.', ['finance', 'essential']],
  ['rich-dad-poor-dad', 'Rich Dad Poor Dad', 'Robert T. Kiyosaki', 'finance', 'The classic personal finance book about assets vs. liabilities and financial education — the best-selling money book ever.', ['finance', 'self-improvement']],
  ['the-psychology-of-money', 'The Psychology of Money', 'Morgan Housel', 'finance', 'Twenty short stories about behavior, risk, and why doing well with money is harder than knowing what to do.', ['finance', 'self-improvement']],
  ['poor-charlies-almanack', 'Poor Charlie\'s Almanack', 'Charles T. Munger', 'finance', 'Warren Buffett\'s partner shares his mental models, worldly wisdom, and investment principles.', ['finance', 'business']],
  ['the-simple-path-to-wealth', 'The Simple Path to Wealth', 'JL Collins', 'finance', 'The lucid guide to index fund investing and financial independence — the book Bogleheads recommend most.', ['finance', 'self-improvement']],
  ['a-random-walk-down-wall-street', 'A Random Walk Down Wall Street', 'Burton G. Malkiel', 'finance', 'The classic case for index investing — why most investors can\'t beat the market and shouldn\'t try.', ['finance', 'self-improvement']],
  ['liars-poker', "Liar's Poker", 'Michael Lewis', 'finance', 'A young bond salesman\'s insider account of 1980s Wall Street greed — the debut that made Michael Lewis famous.', ['finance']],
  ['the-big-short', 'The Big Short', 'Michael Lewis', 'finance', 'The true story of the investors who saw the housing crash coming — the financial crisis explained brilliantly.', ['finance']],
  ['moneyball', 'Moneyball', 'Michael Lewis', 'finance', 'How the Oakland A\'s used data to beat teams with ten times their budget — the book that changed sports.', ['finance', 'business']],
  ['the-4-hour-workweek', 'The 4-Hour Workweek', 'Tim Ferriss', 'productivity', 'The lifestyle-design manifesto: automate, outsource, and escape the 9-to-5 — controversial but influential.', ['productivity', 'self-improvement']],
  ['essentialism', 'Essentialism', 'Greg McKeown', 'productivity', 'The disciplined pursuit of less — doing only what is essential to make the highest possible contribution.', ['productivity', 'self-improvement']],
  ['so-good-they-cant-ignore-you', 'So Good They Can\'t Ignore You', 'Cal Newport', 'productivity', 'Career advice that rejects "follow your passion" — build rare and valuable skills instead.', ['productivity', 'self-improvement']],
  ['range', 'Range', 'David Epstein', 'science', 'Why generalists triumph in a specialized world — the science of when broad experience beats early specialization.', ['science', 'self-improvement']],
  ['grit', 'Grit', 'Angela Duckworth', 'psychology', 'The science of perseverance — why passion and stamina outperform talent in achieving long-term goals.', ['psychology', 'self-improvement']],
  ['mindset', 'Mindset', 'Carol S. Dweck', 'psychology', 'The famous book on growth vs. fixed mindset — how your beliefs about ability shape everything you achieve.', ['psychology', 'self-improvement']],
  ['the-power-of-habit', 'The Power of Habit', 'Charles Duhigg', 'psychology', 'The science of habit loops — cue, routine, reward — and how to change them, from the Pulitzer-winning reporter.', ['psychology', 'self-improvement']],
  ['blink', 'Blink', 'Malcolm Gladwell', 'psychology', 'The power of first impressions and snap judgments — when thin-slicing helps and when it hurts.', ['psychology', 'self-improvement']],
  ['outliers', 'Outliers', 'Malcolm Gladwell', 'psychology', 'What really makes high achievers successful — the 10,000-hour rule, culture, timing, and hidden advantages.', ['psychology', 'self-improvement']],
  ['tipping-point', 'The Tipping Point', 'Malcolm Gladwell', 'psychology', 'How small changes create epidemics — the three rules of epidemics and why ideas spread like viruses.', ['psychology', 'self-improvement']],
  ['man-search-for-meaning', 'Man\'s Search for Meaning', 'Viktor Frankl', 'psychology', 'A Holocaust survivor\'s logotherapy — finding meaning even in suffering. One of the most influential psychology books ever.', ['psychology', 'essential']],
  ['quiet', 'Quiet', 'Susan Cain', 'psychology', 'The power of introverts in a world that can\'t stop talking — a cultural reappraisal of solitude and deep work.', ['psychology', 'self-improvement']],
  ['generations', 'Generations', 'William Strauss & Neil Howe', 'psychology', 'The history of generational cycles — why understanding Boomers, Gen X, Millennials, and Gen Z matters.', ['psychology', 'self-improvement']],
  ['drive', 'Drive', 'Daniel H. Pink', 'business', 'The surprising truth about what motivates us — autonomy, mastery, and purpose beat carrots and sticks.', ['business', 'psychology']],
  ['made-to-stick', 'Made to Stick', 'Chip Heath & Dan Heath', 'business', 'Why some ideas survive and others die — the six traits of contagious ideas.', ['business', 'self-improvement']],
  ['switch', 'Switch', 'Chip Heath & Dan Heath', 'business', 'How to change things when change is hard — the rider, the elephant, and the path.', ['business', 'psychology']],
  ['never-split-the-difference', 'Never Split the Difference', 'Chris Voss', 'business', 'Negotiation tactics from the FBI\'s top hostage negotiator — tactical empathy and calibrated questions.', ['business', 'self-improvement']],
  ['traction', 'Traction', 'Gino Wickman', 'business', 'The Entrepreneurial Operating System — six components for running a company with vision and traction.', ['business']],
  ['clockwork', 'Clockwork', 'Mike Michalowicz', 'business', 'Build a business that runs without you — the entrepreneur\'s guide to systems and delegation.', ['business', 'productivity']],
  ['profit-first', 'Profit First', 'Mike Michalowicz', 'business', 'A cash-flow system that makes profit a habit — bank accounts, percentages, and behavioral psychology for business.', ['business', 'finance']],
  ['the-48-laws-of-power', 'The 48 Laws of Power', 'Robert Greene', 'psychology', 'The definitive guide to power dynamics — Machiavellian principles from history\'s greatest strategists.', ['psychology', 'business']],
  ['the-art-of-war', 'The Art of War', 'Sun Tzu', 'business', 'The ancient Chinese treatise on strategy — 2,500 years old and still taught in business schools and militaries.', ['business', 'self-improvement']],
  ['how-to-win-friends', 'How to Win Friends and Influence People', 'Dale Carnegie', 'self-improvement', 'The classic self-help book on handling people, making friends, and influencing others — best-selling since 1936.', ['self-improvement', 'essential']],
  ['think-and-grow-rich', 'Think and Grow Rich', 'Napoleon Hill', 'self-improvement', 'The 1937 classic on success philosophy — desire, faith, and persistence as keys to wealth.', ['self-improvement', 'finance']],
  ['the-7-habits', 'The 7 Habits of Highly Effective People', 'Stephen R. Covey', 'self-improvement', 'The landmark book on principle-centered leadership — proactivity, beginning with the end in mind, synergy.', ['self-improvement', 'essential']],
  ['the-power-of-now', 'The Power of Now', 'Eckhart Tolle', 'self-improvement', 'A spiritual guide to living in the present moment — one of the best-selling self-help books ever.', ['self-improvement']],
  ['ikigai', 'Ikigai', 'Héctor García & Francesc Miralles', 'self-improvement', 'The Japanese concept of a reason for being — finding the intersection of passion, mission, vocation, and profession.', ['self-improvement']],
  ['the-subtle-art', 'The Subtle Art of Not Giving a F*ck', 'Mark Manson', 'self-improvement', 'A counterintuitive guide to values, pain, and choosing what matters — the anti-self-help self-help book.', ['self-improvement']],
  ['the-magic-of-thinking-big', 'The Magic of Thinking Big', 'David J. Schwartz', 'self-improvement', 'The classic guide to achieving bigger goals through confidence, courage, and expansive thinking.', ['self-improvement']],
  ['the-secret', 'The Secret', 'Rhonda Byrne', 'self-improvement', 'The law of attraction — think positive, attract positive. Controversial but culturally massive.', ['self-improvement']],
  ['the-4-agreements', 'The Four Agreements', 'Don Miguel Ruiz', 'self-improvement', 'A Toltec wisdom guide to personal freedom — be impeccable, don\'t take anything personally, always do your best.', ['self-improvement']],

  // ---------- Health ----------
  ['cant-hurt-me', "Can't Hurt Me", 'David Goggins', 'health', 'A Navy SEAL\'s memoir of overcoming childhood trauma and becoming one of the hardest men alive — the ultramarathon mindset.', ['health', 'self-improvement']],
  ['the-body-keeps-the-score', 'The Body Keeps the Score', 'Bessel van der Kolk', 'health', 'How trauma affects the body and mind — the bestselling book on PTSD and healing.', ['health', 'psychology', 'essential']],
  ['how-not-to-die', 'How Not to Die', 'Michael Greger', 'health', 'Evidence-based nutrition to prevent and reverse disease — the giant compendium of what to eat.', ['health', 'science']],
  ['the-blue-zones', 'The Blue Zones', 'Dan Buettner', 'health', 'The five places where people live longest — the lifestyle habits of the world\'s healthiest populations.', ['health', 'science']],
  ['outlive', 'Outlive', 'Peter Attia', 'health', 'Medicine 3.0 — the science of living longer and better, focused on the four horsemen of chronic disease.', ['health', 'science']],
  ['breath', 'Breath', 'James Nestor', 'health', 'The lost art of breathing well — a journalist\'s journey through ancient practices and modern science.', ['health', 'science']],
  ['salt-fat-acid-heat', 'Salt, Fat, Acid, Heat', 'Samin Nosrat', 'health', 'The James Beard Award-winning masterclass in the four elements of good cooking.', ['health', 'self-improvement']],

  // ---------- Science / history / philosophy ----------
  ['a-brief-history-of-time', 'A Brief History of Time', 'Stephen Hawking', 'science', 'From the Big Bang to black holes — Hawking\'s landmark book making cosmology accessible to everyone.', ['science', 'essential']],
  ['cosmos', 'Cosmos', 'Carl Sagan', 'science', 'The pale blue dot — Sagan\'s poetic journey through space, time, and humanity\'s place in the universe.', ['science', 'essential']],
  ['the-selfish-gene', 'The Selfish Gene', 'Richard Dawkins', 'science', 'The gene\'s-eye view of evolution — the most influential biology book since Darwin.', ['science', 'essential']],
  ['the-origin-of-species', 'On the Origin of Species', 'Charles Darwin', 'science', 'The book that revolutionized biology — natural selection and the theory of evolution.', ['science', 'essential']],
  ['the-double-helix', 'The Double Helix', 'James D. Watson', 'science', 'The insider account of discovering DNA\'s structure — rivalry, egos, and one of science\'s greatest discoveries.', ['science']],
  ['guns-germs-and-steel', 'Guns, Germs, and Steel', 'Jared Diamond', 'science', 'Why some societies conquered others — geography, domestication, and the accidental fates of continents.', ['science', 'history']],
  ['homo-deus', 'Homo Deus', 'Yuval Noah Harari', 'history', 'A brief history of tomorrow — how humans are upgrading from Homo sapiens to Homo deus through technology.', ['history', 'science', 'essential']],
  ['21-lessons', '21 Lessons for the 21st Century', 'Yuval Noah Harari', 'history', 'The challenges of our era — AI, fake news, climate change, and what it means to be human now.', ['history', 'self-improvement']],
  ['the-dawn-of-everything', 'The Dawn of Everything', 'David Graeber & David Wengrow', 'history', 'A radical new history of humanity — challenging the idea that civilization was inevitable.', ['history', 'science']],
  ['factfulness', 'Factfulness', 'Hans Rosling', 'science', 'Ten reasons we\'re wrong about the world — the data optimist\'s guide to understanding global progress.', ['science', 'self-improvement']],
  ['the-structure-of-scientific-revolutions', 'The Structure of Scientific Revolutions', 'Thomas S. Kuhn', 'science', 'The classic on how science actually advances — paradigms, anomalies, and revolutionary change.', ['science']],
  ['surely-youre-joking', "Surely You're Joking, Mr. Feynman!", 'Richard Feynman', 'science', 'The Nobel physicist\'s hilarious memoir — adventures in curiosity, safecracking, and thinking for yourself.', ['science', 'biography', 'self-improvement']],
  ['the-code-breaker', 'The Code Breaker', 'Walter Isaacson', 'technology', 'Jennifer Doudna\'s story — the Nobel-winning discovery of CRISPR gene editing and the ethics of rewriting life.', ['technology', 'science']],
  ['chaos', 'Chaos', 'James Gleick', 'science', 'The story of chaos theory — butterflies, fractals, and the science of the unpredictable.', ['science']],
  ['meditations', 'Meditations', 'Marcus Aurelius', 'philosophy', 'The Stoic emperor\'s private journal — 2,000-year-old wisdom on duty, mortality, and inner peace.', ['philosophy', 'essential']],
  ['thus-spoke-zarathustra', 'Thus Spoke Zarathustra', 'Friedrich Nietzsche', 'philosophy', 'The philosophy of the Übermensch — God is dead, and we must create our own meaning.', ['philosophy']],
  ['the-prince', 'The Prince', 'Niccolò Machiavelli', 'philosophy', 'The ruthless handbook of statecraft — is it better to be loved or feared?', ['philosophy', 'business']],
  ['the-communist-manifesto', 'The Communist Manifesto', 'Karl Marx & Friedrich Engels', 'philosophy', 'The pamphlet that shook the world — class struggle, historical materialism, and the workers of the world unite.', ['philosophy', 'history']],
  ['the-republic', 'The Republic', 'Plato', 'philosophy', 'The founding work of Western philosophy — justice, the ideal state, and the allegory of the cave.', ['philosophy', 'essential']],

  // ---------- Technology ----------
  ['the-mythical-man-month', 'The Mythical Man-Month', 'Frederick P. Brooks Jr.', 'technology', 'Why adding people to a late project makes it later — the classic essays on software engineering.', ['technology']],
  ['the-pragmatic-programmer', 'The Pragmatic Programmer', 'David Thomas & Andrew Hunt', 'technology', 'The classic programming career book — pragmatism, broken windows, and DRY principles.', ['technology', 'essential']],
  ['clean-code', 'Clean Code', 'Robert C. Martin', 'technology', 'How to write code that humans can read — the craft of software craftsmanship.', ['technology']],
  ['design-of-everyday-things', 'The Design of Everyday Things', 'Don Norman', 'technology', 'Why some products are a delight and others infuriating — the classic on usability and human-centered design.', ['technology', 'design']],
  ['the-phoenix-project', 'The Phoenix Project', 'Gene Kim, Kevin Behr & George Spafford', 'technology', 'A novel about IT disaster and DevOps transformation — the business page-turner that launched a movement.', ['technology', 'business']],
  ['accelerate', 'Accelerate', 'Nicole Forsgren, Jez Humble & Gene Kim', 'technology', 'The science of high-performing technology organizations — four key metrics that predict success.', ['technology', 'business']],
  ['the-devops-handbook', 'The DevOps Handbook', 'Gene Kim et al.', 'technology', 'How to implement DevOps — the practical companion to The Phoenix Project.', ['technology', 'business']],
  // ---------- More famous additions ----------
  ['the-woman-who-smashed-codes', 'The Woman Who Smashed Codes', 'Jason Fagone', 'technology', 'Hedy Lamarr — Hollywood star and inventor of frequency-hopping spread spectrum, the foundation of Wi-Fi and Bluetooth.', ['technology', 'science', 'biography']],
  ['unbroken', 'Unbroken', 'Laura Hillenbrand', 'biography', 'Louis Zamperini\'s story — Olympic runner, WWII POW survivor, and redemption. The basis for the Coen brothers\' film.', ['biography', 'essential']],
  ['the-invisible-life-of-addie-larue', 'The Invisible Life of Addie LaRue', 'V.E. Schwab', 'fiction', 'A woman cursed to be forgotten trades her mortality for eternity — until someone remembers her name.', ['fiction']],
  ['project-hail-mary', 'Project Hail Mary', 'Andy Weir', 'fiction', 'A lone astronaut wakes on a spaceship with no memory of his mission — humanity\'s last hope, solved through science.', ['fiction', 'science']],
  ['the-daily-stoic', 'The Daily Stoic', 'Ryan Holiday', 'philosophy', '366 daily meditations on Stoic wisdom — the accessible entry point to Marcus Aurelius and Seneca.', ['philosophy', 'self-improvement']],
  ['the-power-of-fun', 'The Power of Fun', 'Catherine Price', 'psychology', 'Why fun is a serious matter — and how to bring more of it into work and life.', ['psychology', 'self-improvement']],
];

// Filter out sentinel/skip entries (empty slug marker or missing fields)
const books = BOOKS.filter(
  (b) => b[0] && !b[0].includes('skip') && !b[0].includes('duplicate') && b[1] && b[1] !== 'skip' && b[4]
);

const coverHtml = (title, author) =>
  `<div style="width: 100%; height: 100%; background: var(--background); display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 1rem; color: var(--foreground); font-family: 'Cormorant Garamond', Georgia, serif; box-sizing: border-box; overflow: hidden;"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&display=swap" rel="stylesheet"><div style="font-size: 1.5rem; font-weight: 600; margin-bottom: 0.5rem; text-align: center; line-height: 1.2;">${title}</div><div style="font-size: 0.875rem; font-weight: 400; opacity: 0.9;">${author}</div></div>`;

let created = 0;
let skipped = 0;
for (const [slug, title, author, topic, description, collections] of books) {
  const dir = path.join(BOOKS_DIR, slug);
  const file = path.join(dir, 'book.json');
  if (fs.existsSync(file)) {
    skipped++;
    continue;
  }
  fs.mkdirSync(dir, { recursive: true });
  const book = {
    id: slug,
    slug,
    title,
    author,
    description,
    topic,
    languages: ['en'],
    formats: ['concise', 'detailed'],
    readingTime: { concise: 15, detailed: 45 },
    cover: { type: 'html', html: coverHtml(title, author) },
    collections,
    chapters: [],
  };
  fs.writeFileSync(file, JSON.stringify(book, null, 2));
  created++;
}
console.log(`Created ${created} book stubs, skipped ${skipped} existing.`);
console.log(`Total books in catalog: ${fs.readdirSync(BOOKS_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).length}`);
