'use strict';

const TOPICS = [
  'Data Structures and Algorithms',
  'JavaScript',
  'React.js',
  'Node.js',
  'Express.js',
  'MongoDB',
  'SQL',
  'Operating Systems',
  'DBMS',
  'Computer Networks',
  'HR Questions'
];

const SEED_QUESTIONS = [
  {
    topic: 'Data Structures and Algorithms',
    difficulty: 'Easy',
    question: 'How do you find two numbers in an array that add up to a specific target in O(n) time?',
    answer: 'Use a Hash Map to store each visited number and its index. For each element x, check if (target - x) already exists in the map.',
    explanation: 'A brute-force nested loop takes O(n^2) time. By trading O(n) extra space for a hash map lookup, each element is processed once in O(1) average lookup time, yielding O(n) overall time complexity.',
    tags: ['arrays', 'hash-map', 'two-sum']
  },
  {
    topic: 'Data Structures and Algorithms',
    difficulty: 'Medium',
    question: 'Explain how a Least Recently Used (LRU) Cache achieves O(1) get and put operations.',
    answer: 'Combine a Hash Map (key -> node reference) with a Doubly Linked List ordered from most recently used (head) to least recently used (tail).',
    explanation: 'The hash map provides O(1) lookup by key, while the doubly linked list allows O(1) removal and insertion at the head when a node is accessed or evicted from the tail.',
    tags: ['cache', 'linked-list', 'hash-map']
  },
  {
    topic: 'Data Structures and Algorithms',
    difficulty: 'Hard',
    question: 'How does Dijkstra’s algorithm work and why does it fail on graphs with negative edge weights?',
    answer: 'Dijkstra greedily relaxes the unvisited vertex with the smallest tentative distance using a min-priority queue. It assumes adding an edge never decreases path cost, which breaks with negative weights.',
    explanation: 'Once Dijkstra marks a node as settled, it never revisits it. A negative edge discovered later could create a shorter path to an already settled node. Use Bellman-Ford when negative edges exist.',
    tags: ['graphs', 'shortest-path', 'greedy']
  },
  {
    topic: 'JavaScript',
    difficulty: 'Easy',
    question: 'What is the difference between == and ===, and how does closure work in JavaScript?',
    answer: '== performs type coercion before comparison, while === checks both value and type strictly. A closure is a function bundled with its lexical environment, retaining access to outer variables after the outer function returns.',
    explanation: 'Closures power private state, factory functions, and React hooks. Strict equality (===) prevents subtle coercion bugs like "" == 0 evaluating to true.',
    tags: ['equality', 'closures', 'lexical-scope']
  },
  {
    topic: 'JavaScript',
    difficulty: 'Medium',
    question: 'Explain the JavaScript Event Loop, Macrotasks, and Microtasks.',
    answer: 'The call stack executes synchronous code; Web APIs handle async callbacks. After each macrotask (setTimeout, I/O), the event loop drains the entire microtask queue (Promise.then, queueMicrotask) before rendering or starting the next macrotask.',
    explanation: 'Understanding microtask priority explains why Promise.resolve().then(...) always runs before setTimeout(..., 0).',
    tags: ['event-loop', 'promises', 'async']
  },
  {
    topic: 'React.js',
    difficulty: 'Easy',
    question: 'Why does React require unique keys when rendering lists, and why should array indices be avoided for dynamic lists?',
    answer: 'Keys help React’s reconciliation algorithm identify which items changed, were added, or removed. Using array indices causes state and DOM mismatches if items are reordered or inserted.',
    explanation: 'Stable unique IDs preserve component identity across renders and avoid unnecessary DOM mutations or stale form input values.',
    tags: ['reconciliation', 'keys', 'virtual-dom']
  },
  {
    topic: 'React.js',
    difficulty: 'Medium',
    question: 'When should you use useMemo and useCallback, and what is the cost of overusing them?',
    answer: 'Use useMemo for expensive derived calculations and useCallback to preserve function reference equality for memoized child components (React.memo) or effect dependencies. Overuse adds memory overhead and comparison cost.',
    explanation: 'Measure performance first with React Profiler before adding memoization everywhere.',
    tags: ['hooks', 'performance', 'memoization']
  },
  {
    topic: 'Node.js',
    difficulty: 'Medium',
    question: 'How does Node.js handle concurrency with a single JavaScript thread?',
    answer: 'Node.js delegates non-blocking I/O to the OS kernel via libuv and uses a small C++ thread pool (default 4 threads) for blocking operations like fs, crypto, and DNS lookup.',
    explanation: 'While JS execution is single-threaded, I/O happens asynchronously in parallel, allowing thousands of concurrent connections without per-request OS threads. CPU-heavy tasks should use Worker Threads.',
    tags: ['libuv', 'event-loop', 'concurrency']
  },
  {
    topic: 'Node.js',
    difficulty: 'Easy',
    question: 'What is the difference between process.nextTick() and setImmediate()?',
    answer: 'process.nextTick() runs immediately after the current operation before the event loop continues, whereas setImmediate() runs in the check phase after I/O callbacks.',
    explanation: 'Recursive process.nextTick() calls can starve the event loop, while setImmediate() yields to pending I/O events.',
    tags: ['timers', 'event-loop', 'node-internals']
  },
  {
    topic: 'Express.js',
    difficulty: 'Easy',
    question: 'How does middleware chaining work in Express.js and how is centralized error handling implemented?',
    answer: 'Middleware functions receive (req, res, next) and execute sequentially. Error-handling middleware takes 4 parameters (err, req, res, next) and must be registered after routes.',
    explanation: 'Passing an error to next(err) skips remaining regular middleware and jumps directly to the 4-argument error handler, keeping error formatting and HTTP status codes consistent.',
    tags: ['middleware', 'error-handling', 'rest-api']
  },
  {
    topic: 'Express.js',
    difficulty: 'Medium',
    question: 'How do you protect an Express API from common web vulnerabilities like XSS, brute force, and oversized payloads?',
    answer: 'Use helmet() for security headers, express-rate-limit on auth routes, cors() with explicit allowed origins, express.json({ limit }) to cap body size, and strict schema validation.',
    explanation: 'Defense-in-depth combines transport, header, rate, and payload validation layers before hitting business logic.',
    tags: ['security', 'helmet', 'rate-limiting']
  },
  {
    topic: 'MongoDB',
    difficulty: 'Medium',
    question: 'When should you embed documents vs. reference them in MongoDB schema design?',
    answer: 'Embed data that is bounded, small, and frequently read together (1-to-few). Reference documents when relationships are unbounded (1-to-many/many-to-many) or updated independently.',
    explanation: 'Embedding avoids joins ($lookup) and supports atomic single-document updates, while referencing prevents hitting the 16MB BSON document limit.',
    tags: ['schema-design', 'embedding', 'referencing']
  },
  {
    topic: 'MongoDB',
    difficulty: 'Hard',
    question: 'How does the MongoDB Aggregation Pipeline work, and how do indexes improve $match performance?',
    answer: 'Aggregation processes documents through sequential stages ($match, $group, $sort, $project). Placing $match and $sort early allows MongoDB to use B-tree indexes before scanning documents.',
    explanation: 'Always filter early with $match and project only needed fields to minimize memory passed between pipeline stages.',
    tags: ['aggregation', 'indexes', 'performance']
  },
  {
    topic: 'SQL',
    difficulty: 'Easy',
    question: 'What is the difference between WHERE and HAVING clauses in SQL?',
    answer: 'WHERE filters individual rows before grouping, whereas HAVING filters grouped aggregates after GROUP BY is applied.',
    explanation: 'For example, filter active students with WHERE first, then use HAVING AVG(score) > 80 after grouping by department.',
    tags: ['clauses', 'aggregation', 'queries']
  },
  {
    topic: 'SQL',
    difficulty: 'Medium',
    question: 'Explain INNER JOIN, LEFT JOIN, and how window functions differ from GROUP BY.',
    answer: 'INNER JOIN returns matching rows from both tables; LEFT JOIN keeps all left rows with NULLs for non-matches. Window functions (OVER()) compute aggregates across partitions without collapsing individual rows.',
    explanation: 'Window functions like ROW_NUMBER() and RANK() are ideal for top-N per category queries.',
    tags: ['joins', 'window-functions', 'relational']
  },
  {
    topic: 'Operating Systems',
    difficulty: 'Medium',
    question: 'What are the four Coffman conditions required for a deadlock, and how can deadlocks be prevented?',
    answer: 'Mutual exclusion, Hold and Wait, No Preemption, and Circular Wait. Breaking any one condition (most commonly Circular Wait via resource ordering) prevents deadlock.',
    explanation: 'In practice, systems enforce lock acquisition order or use timeouts/deadlock detection graphs.',
    tags: ['deadlock', 'concurrency', 'processes']
  },
  {
    topic: 'Operating Systems',
    difficulty: 'Easy',
    question: 'Compare Processes and Threads in an operating system.',
    answer: 'Processes have isolated virtual memory spaces and higher context-switch overhead. Threads within the same process share heap/code memory and only maintain separate stacks and registers.',
    explanation: 'Because threads share memory, synchronization primitives (mutexes, semaphores) are required to prevent race conditions.',
    tags: ['processes', 'threads', 'memory']
  },
  {
    topic: 'DBMS',
    difficulty: 'Medium',
    question: 'Explain ACID properties in database transactions and database normalization (1NF, 2NF, 3NF).',
    answer: 'ACID stands for Atomicity, Consistency, Isolation, and Durability. Normalization removes redundancy: 1NF (atomic values), 2NF (no partial dependency), 3NF (no transitive dependency).',
    explanation: 'Higher normal forms reduce update anomalies, though selective denormalization is sometimes used for read-heavy analytics.',
    tags: ['acid', 'normalization', 'transactions']
  },
  {
    topic: 'Computer Networks',
    difficulty: 'Easy',
    question: 'Walk through what happens when you type a URL in the browser (DNS, TCP, TLS, HTTP).',
    answer: 'Browser resolves domain via DNS cache/recursive resolver, opens a TCP connection (3-way handshake), negotiates TLS encryption for HTTPS, sends an HTTP request, and renders the returned HTML/assets.',
    explanation: 'Understanding each step helps diagnose latency bottlenecks such as DNS lookup time, TLS handshake, or TTFB.',
    tags: ['http', 'dns', 'tcp-tls']
  },
  {
    topic: 'Computer Networks',
    difficulty: 'Medium',
    question: 'Compare TCP and UDP, and explain why HTTP/3 switched to QUIC over UDP.',
    answer: 'TCP guarantees ordered, reliable delivery with congestion control; UDP is connectionless and low-latency without ordering guarantees. QUIC builds encryption and independent streams over UDP to eliminate TCP head-of-line blocking.',
    explanation: 'HTTP/3 over QUIC enables faster 0-RTT/1-RTT connection establishment and seamless network switching on mobile.',
    tags: ['tcp', 'udp', 'quic']
  },
  {
    topic: 'HR Questions',
    difficulty: 'Easy',
    question: 'How do you structure a strong answer to "Tell me about a challenging bug or conflict you solved"?',
    answer: 'Use the STAR method: Situation (context), Task (your responsibility), Action (specific steps you took), and Result (measurable outcome and what you learned).',
    explanation: 'Keep the focus on ownership, collaborative communication, root-cause thinking, and concrete impact rather than blaming teammates.',
    tags: ['star-method', 'behavioral', 'communication']
  },
  {
    topic: 'HR Questions',
    difficulty: 'Medium',
    question: 'Why should we hire you, and where do you see your engineering career in 3 years?',
    answer: 'Align your proven technical strengths and real project outcomes with the team’s immediate problems, then express a realistic growth trajectory toward deeper architecture, ownership, and mentoring.',
    explanation: 'Avoid generic buzzwords; cite specific projects, technologies, and measurable results you delivered.',
    tags: ['motivation', 'career-goals', 'fit']
  }
];

module.exports = { TOPICS, SEED_QUESTIONS };
