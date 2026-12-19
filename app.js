const seedPosts = [
  {
    id: 'post-maya',
    author: 'Maya Chen',
    initial: 'M',
    avatar: 'avatar-maya',
    time: '18 min ago · Plant people',
    text: 'My balcony tomatoes finally made it! Tiny victories, but I’m celebrating every single one 🍅',
    art: 'garden',
    likes: 18,
    comments: 4,
  },
  {
    id: 'post-jordan',
    author: 'Jordan Lee',
    initial: 'J',
    avatar: 'avatar-jordan',
    time: '1 hr ago · City makers',
    text: 'Opened the doors to my little studio today. Still smells like fresh paint and possibility.',
    art: 'studio',
    likes: 32,
    comments: 8,
  },
  {
    id: 'post-rae',
    author: 'Rae Williams',
    initial: 'R',
    avatar: 'avatar-rae',
    time: '3 hrs ago',
    text: 'A reminder from your friendly neighborhood human: it counts even if all you did today was get through today. 🌷',
    likes: 57,
    comments: 12,
  },
];

const initialMessages = {
  maya: [
    { from: 'Maya Chen', text: 'Hey Alex! Are you still up for the plant swap this weekend?', time: '10:24 AM' },
    { from: 'Alex Morgan', text: 'Absolutely! I have a few cuttings ready to go 🌱', time: '10:26 AM' },
    { from: 'Maya Chen', text: 'That sounds like a lovely plan!', time: '10:28 AM' },
  ],
  jordan: [
    { from: 'Jordan Lee', text: 'The studio is finally open! I thought you might like to see it.', time: 'Yesterday' },
    { from: 'Alex Morgan', text: 'It looks wonderful — congratulations!', time: 'Yesterday' },
  ],
};

const defaultReports = [{
  id: 'sample-report',
  reporter: 'Maya Chen',
  excerpt: 'You deserve to feel safe here.',
  reason: 'Harassment or bullying',
  context: 'Sample report · fictional demo content',
  status: 'pending',
}];

const groups = [
  { name: 'Plant people', category: 'Nature · 2.4k members', icon: '✿', style: 'dot-peach' },
  { name: 'City makers', category: 'Creativity · 1.8k members', icon: '⌂', style: 'dot-lilac' },
  { name: 'Slow Sundays', category: 'Lifestyle · 890 members', icon: '☼', style: 'dot-yellow' },
  { name: 'Good food club', category: 'Food · 3.1k members', icon: '♡', style: 'dot-peach' },
];

const friends = [
  ['Maya Chen', 'Plant person & sunny-day enthusiast', 'M', 'avatar-maya'],
  ['Jordan Lee', 'Artist, maker, community builder', 'J', 'avatar-jordan'],
  ['Rae Williams', 'Collector of little joys', 'R', 'avatar-rae'],
  ['Sam Rivera', 'Growing things, slowly', 'S', 'avatar-sam'],
];

const load = (key, fallback) => {
  try {
    const saved = localStorage.getItem(`instances-${key}`);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.warn(`Could not load ${key} from local storage.`, error);
    return fallback;
  }
};

const save = (key, value) => {
  try {
    localStorage.setItem(`instances-${key}`, JSON.stringify(value));
  } catch (error) {
    showToast('This browser could not save your demo changes.');
    console.error(`Could not save ${key} to local storage.`, error);
  }
};

let posts = load('posts', seedPosts);
let reports = load('reports', defaultReports);
let audit = load('audit', []);
let savedPostIds = load('saved', []);
let activeConversation = 'maya';
let pendingReport = null;
let toastTimer;

const feed = document.querySelector('#feed');
const savedFeed = document.querySelector('#saved-feed');
const toast = document.querySelector('#toast');

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function renderPost(post) {
  const saved = savedPostIds.includes(post.id);
  return `<article class="post-card card" data-post-id="${escapeHTML(post.id)}">
    <div class="post-author"><span class="avatar ${escapeHTML(post.avatar)}">${escapeHTML(post.initial)}</span><span class="post-author-info"><strong>${escapeHTML(post.author)}</strong><small>${escapeHTML(post.time)}</small></span><button class="post-menu" aria-label="More options">•••</button></div>
    <p class="post-text">${escapeHTML(post.text)}</p>
    ${post.art ? `<div class="post-art art-${escapeHTML(post.art)}" role="img" aria-label="A warm-toned illustration for this post"><span>${post.art === 'garden' ? '🌿  🍅  🌱' : '🪴  🎨  ☀️'}</span></div>` : ''}
    <div class="post-meta">♡ ${Number(post.likes)} people · ${Number(post.comments)} comments</div>
    <div class="post-actions"><button class="post-action like-button">♡ &nbsp; Like</button><button class="post-action comment-button">▢ &nbsp; Comment</button><button class="post-action save-button ${saved ? 'liked' : ''}">${saved ? '♥' : '⌑'} &nbsp; ${saved ? 'Saved' : 'Save'}</button></div>
  </article>`;
}

function renderFeed() {
  feed.innerHTML = posts.map(renderPost).join('');
  document.querySelector('#empty-feed').hidden = posts.length > 0;
  savedFeed.innerHTML = posts.filter((post) => savedPostIds.includes(post.id)).map(renderPost).join('');
  document.querySelector('#empty-saved').hidden = savedPostIds.length > 0;
}

function renderMessages() {
  const people = { maya: { name: 'Maya Chen', avatar: 'avatar-maya', initial: 'M' }, jordan: { name: 'Jordan Lee', avatar: 'avatar-jordan', initial: 'J' } };
  const person = people[activeConversation];
  document.querySelector('#chat-name').textContent = person.name;
  document.querySelector('.thread-header .avatar').className = `avatar ${person.avatar}`;
  document.querySelector('.thread-header .avatar').textContent = person.initial;
  document.querySelectorAll('.conversation').forEach((button) => button.classList.toggle('active', button.dataset.conversation === activeConversation));
  const messages = load(`messages-${activeConversation}`, initialMessages[activeConversation]);
  document.querySelector('#thread-messages').innerHTML = messages.map((message) => {
    const received = message.from !== 'Alex Morgan';
    return `<div class="message ${received ? 'received' : 'sent'}" tabindex="0">${escapeHTML(message.text)}<time>${escapeHTML(message.time)}</time>${received ? '<button class="report-message">Report this excerpt</button>' : ''}</div>`;
  }).join('');
}

function renderSafety() {
  const list = document.querySelector('#reports-list');
  document.querySelector('#report-count').textContent = reports.filter((report) => report.status === 'pending').length;
  list.innerHTML = reports.length ? reports.map((report) => `<article class="report-item">
    <strong>Reported by ${escapeHTML(report.reporter)}</strong><small>${escapeHTML(report.reason)} · ${escapeHTML(report.context)}</small>
    <p>“${escapeHTML(report.excerpt)}”</p>
    ${report.status === 'pending' ? `<button class="report-review" data-report-id="${escapeHTML(report.id)}">Review excerpt</button>` : '<span class="reviewed-label">✓ Reviewed</span>'}
  </article>`).join('') : '<p class="empty-state">No reports. That’s a good thing.</p>';
  document.querySelector('#audit-list').innerHTML = audit.length
    ? [...audit].reverse().map((entry) => `<div class="audit-item"><strong>${escapeHTML(entry.action)}</strong><small>${escapeHTML(entry.time)} · ${escapeHTML(entry.detail)}</small></div>`).join('')
    : '<p class="empty-state">Reviews are recorded here.</p>';
}

function openView(name) {
  document.querySelectorAll('.view').forEach((view) => view.classList.toggle('active', view.id === `view-${name}`));
  document.querySelectorAll('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.view === name));
  if (name === 'safety') renderSafety();
  if (name === 'messages') renderMessages();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-view]').forEach((button) => {
  button.addEventListener('click', () => openView(button.dataset.view));
});

document.querySelector('#composer-prompt').addEventListener('click', () => {
  const input = document.querySelector('#post-input');
  input.hidden = false;
  input.focus();
});

document.querySelector('#publish-button').addEventListener('click', () => {
  const input = document.querySelector('#post-input');
  if (input.hidden) {
    input.hidden = false;
    input.focus();
    return;
  }
  const text = input.value.trim();
  if (!text) {
    showToast('Write a little something before sharing.');
    input.focus();
    return;
  }
  posts.unshift({ id: `post-${Date.now()}`, author: 'Alex Morgan', initial: 'A', avatar: 'avatar-self', time: 'Just now', text, likes: 0, comments: 0 });
  save('posts', posts);
  input.value = '';
  input.hidden = true;
  renderFeed();
  showToast('Your moment is on the feed.');
});

document.body.addEventListener('click', (event) => {
  const like = event.target.closest('.like-button');
  if (like) {
    like.classList.toggle('liked');
    like.textContent = like.classList.contains('liked') ? '♥  Liked' : '♡  Like';
    return;
  }
  const saveButton = event.target.closest('.save-button');
  if (saveButton) {
    const id = saveButton.closest('[data-post-id]').dataset.postId;
    savedPostIds = savedPostIds.includes(id) ? savedPostIds.filter((savedId) => savedId !== id) : [...savedPostIds, id];
    save('saved', savedPostIds);
    renderFeed();
    return;
  }
  const reportButton = event.target.closest('.report-message');
  if (reportButton) {
    const message = reportButton.closest('.message');
    pendingReport = message.childNodes[0].textContent.trim();
    document.querySelector('#reported-excerpt').textContent = pendingReport;
    document.querySelector('#report-reason').value = '';
    document.querySelector('#report-dialog').showModal();
    return;
  }
  const reviewButton = event.target.closest('.report-review');
  if (reviewButton) {
    const report = reports.find((item) => item.id === reviewButton.dataset.reportId);
    if (!report) return;
    report.status = 'reviewed';
    audit.push({ action: 'Reviewed a user-reported excerpt', detail: `${report.reporter} · ${report.reason}`, time: new Date().toLocaleString() });
    save('reports', reports);
    save('audit', audit);
    renderSafety();
    showToast('Review recorded in the activity log.');
    return;
  }
  const story = event.target.closest('[data-story]');
  if (story) showToast(story.dataset.story === 'Your story' ? 'Stories are a demo feature.' : `Opening ${story.dataset.story}.`);
  const join = event.target.closest('.join-button');
  if (join) {
    join.textContent = '✓';
    join.disabled = true;
    showToast('You joined the community.');
  }
  if (event.target.closest('.comment-button')) showToast('Comments are ready for this demo.');
});

document.querySelector('#report-form').addEventListener('submit', (event) => {
  if (event.submitter?.value !== 'submit') return;
  event.preventDefault();
  const reason = document.querySelector('#report-reason').value;
  if (!reason || !pendingReport) return;
  reports.push({ id: `report-${Date.now()}`, reporter: 'Alex Morgan', excerpt: pendingReport, reason, context: 'User-submitted excerpt · just now', status: 'pending' });
  save('reports', reports);
  pendingReport = null;
  document.querySelector('#report-dialog').close();
  showToast('Only this excerpt was sent to the Safety Desk.');
});

document.querySelectorAll('.conversation').forEach((button) => button.addEventListener('click', () => {
  activeConversation = button.dataset.conversation;
  renderMessages();
}));

document.querySelector('#message-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.querySelector('#message-input');
  const text = input.value.trim();
  if (!text) return;
  const messages = load(`messages-${activeConversation}`, initialMessages[activeConversation]);
  messages.push({ from: 'Alex Morgan', text, time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) });
  save(`messages-${activeConversation}`, messages);
  input.value = '';
  renderMessages();
  showToast('Message added to this local demo.');
});

document.querySelector('#friends-grid').innerHTML = friends.map(([name, bio, initial, avatar]) => `<article class="person-card"><span class="avatar ${avatar}">${initial}</span><strong>${name}</strong><small>${bio}</small><button class="outline-button">View profile</button></article>`).join('');
document.querySelector('#groups-grid').innerHTML = groups.map((group) => `<article class="group-card"><span class="community-dot ${group.style}">${group.icon}</span><strong>${group.name}</strong><small>${group.category}</small><button class="outline-button">Join community</button></article>`).join('');

document.querySelector('#search-input').addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  const query = event.currentTarget.value.trim().toLowerCase();
  if (!query) return;
  const match = posts.find((post) => post.author.toLowerCase().includes(query) || post.text.toLowerCase().includes(query));
  if (match) {
    openView('home');
    document.querySelector(`[data-post-id="${CSS.escape(match.id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(`Found a moment from ${match.author}.`);
  } else {
    showToast('No moments found. Try a friend’s name or a topic.');
  }
});

document.querySelector('#customize-button').addEventListener('click', () => showToast('Your space, your pace — more themes coming soon.'));
document.querySelector('#story-next').addEventListener('click', () => showToast('You’re all caught up on little moments.'));
document.querySelector('#birthday-button').addEventListener('click', () => showToast('A little birthday wish is on its way to Rae.'));
document.querySelector('#create-group').addEventListener('click', () => showToast('Community creation is a demo feature.'));
document.querySelector('#sort-button').addEventListener('click', (event) => {
  posts.reverse();
  save('posts', posts);
  renderFeed();
  event.currentTarget.textContent = event.currentTarget.textContent.startsWith('For you') ? 'Recent⌄' : 'For you⌄';
});
document.querySelector('#privacy-link').addEventListener('click', (event) => { event.preventDefault(); showToast('This prototype stores demo content only in this browser.'); });
document.querySelector('#about-link').addEventListener('click', (event) => { event.preventDefault(); showToast('Instances is a privacy-first social app prototype.'); });

renderFeed();
renderMessages();
