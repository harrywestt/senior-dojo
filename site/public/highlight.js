  const KW = {
    cs: 'public|private|protected|internal|async|await|var|return|class|interface|record|new|throw|is|null|void|readonly|static|if|else|using|this|true|false|bool|string|int',
    sql: 'select|from|where|join|left|inner|on|group|by|order|and|or|not|in|is|null|as|having|sum|count',
    ts: 'const|let|function|return|export|import|from|type|interface|async|await|new|if|else|true|false',
  };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function highlight(line, lang) {
    const kw = new RegExp('^(' + KW[lang] + ')$', lang === 'sql' ? 'i' : '');
    const re = lang === 'sql'
      ? /(--.*$)|('(?:[^'\\]|\\.)*')|(\b\d+\b)|(\b[A-Za-z_]\w*\b)|([\s\S])/g
      : /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(\b\d+\b)|(\b[A-Za-z_]\w*\b)|([\s\S])/g;
    let out = '', m;
    while ((m = re.exec(line))) {
      if (m[1]) out += '<span class="t-c">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="t-s">' + esc(m[2]) + '</span>';
      else if (m[3]) out += '<span class="t-n">' + m[3] + '</span>';
      else if (m[4]) {
        const w = m[4];
        if (kw.test(w)) out += '<span class="t-k">' + w + '</span>';
        else if (line[re.lastIndex] === '(') out += '<span class="t-f">' + w + '</span>';
        else if (/^[A-Z]/.test(w) && lang !== 'sql') out += '<span class="t-t">' + w + '</span>';
        else out += w;
      } else out += esc(m[5]);
    }
    return out;
  }
