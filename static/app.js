const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

document.addEventListener('DOMContentLoaded', () => {
  $('#generateBtn').addEventListener('click', onGenerate);
  $('#publishBtn').addEventListener('click', onPublish);
  $('#cancelBtn').addEventListener('click', () => { $('#results').classList.add('hidden'); });
  loadPosts();
});

function getFormDataObj() {
  const fm = document.getElementById('craftForm');
  const fd = new FormData(fm);
  const obj = {};
  for (const [k,v] of fd.entries()) {
    obj[k] = v;
  }
  return obj;
}

async function onGenerate() {
  const btn = $('#generateBtn');
  btn.disabled = true; btn.textContent = 'Generating…';
  $('#status').textContent = '';
  try {
    const payload = getFormDataObj();
    const resp = await fetch('/generate', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!data.ok) {
      alert('Generation failed: ' + (data.error || 'unknown'));
      return;
    }
    $('#story').value = data.story || '';
    $('#description').value = data.description || '';
    $('#artisan').value = data.artisan || '';
    $('#tags').value = (data.tags || []).join(', ');
    $('#results').classList.remove('hidden');
    // keep form data (image) as is until publish
  } catch (err) {
    alert('Network error: ' + err.message);
  } finally {
    btn.disabled = false; btn.textContent = '⚡ Generate AI Story';
  }
}

async function onPublish() {
  const btn = $('#publishBtn');
  btn.disabled = true; btn.textContent = 'Publishing…';
  $('#status').textContent = '';
  try {
    // Build FormData combining craftForm + generated fields
    const craftForm = document.getElementById('craftForm');
    const formData = new FormData(craftForm);
    formData.set('story', $('#story').value);
    formData.set('description', $('#description').value);
    formData.set('artisan', $('#artisan').value);
    formData.set('tags', $('#tags').value);

    const res = await fetch('/publish', { method: 'POST', body: formData });
    const data = await res.json();
    if (!data.ok) {
      $('#status').textContent = 'Error: ' + (data.error || 'unknown');
      return;
    }
    $('#status').textContent = 'Published!';
    // hide results, clear form
    $('#results').classList.add('hidden');
    craftForm.reset();
    // reload posts
    await loadPosts();
  } catch (err) {
    $('#status').textContent = 'Network error';
  } finally {
    btn.disabled = false; btn.textContent = '⬆ Publish';
  }
}

async function loadPosts() {
  try {
    const res = await fetch('/posts');
    const data = await res.json();
    const list = $('#postsList');
    list.innerHTML = '';
    if (!data.ok) {
      list.textContent = 'Failed to load posts.';
      return;
    }
    const posts = data.posts || [];
    posts.slice(0, 20).forEach(p => {
      const div = document.createElement('div');
      div.className = 'post';
      const imgHtml = p.image ? `<img src="${p.image}" alt="${escapeHtml(p.productName)}">` : '';
      div.innerHTML = `${imgHtml}
        <div class="post-body">
          <h3>${escapeHtml(p.productName)} — Rs. ${escapeHtml(p.price || 'N/A')}</h3>
          <p class="desc">${escapeHtml(p.description)}</p>
          <p class="story"><strong>Story:</strong> ${escapeHtml(p.story)}</p>
          <p class="artisan"><strong>Meet the Artisan:</strong> ${escapeHtml(p.artisan)}</p>
          <p class="tags">${(p.tags || []).map(t => '#' + escapeHtml(t)).join(' ')}</p>
        </div>`;
      list.appendChild(div);
    });
    if(posts.length === 0) list.textContent = 'No posts yet — publish the first story!';
  } catch (err) {
    console.error(err);
  }
}

function escapeHtml(s) {
  if (!s) return '';
  return s.replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;" }[m]));
}
