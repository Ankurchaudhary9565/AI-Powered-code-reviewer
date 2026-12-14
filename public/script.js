const codeBox = document.getElementById('code');
const button = document.getElementById('reviewBtn');
const output = document.getElementById('output');

async function reviewCode() {
  button.disabled = true;
  button.textContent = 'Reviewing…';
  output.textContent = 'Reviewing your code…';
  try {
    const response = await fetch('/ai/get-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: codeBox.value })
    });
    const text = await response.text();
    if (!response.ok) throw new Error(text);
    output.innerHTML = DOMPurify.sanitize(marked.parse(text));
    output.querySelectorAll('pre code').forEach(block => hljs.highlightElement(block));
  } catch (error) {
    output.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = 'Review';
  }
}

button.addEventListener('click', reviewCode);
