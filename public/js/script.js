// Função para mostrar alertas
function showAlert(message, type) {
  const alertContainer = document.getElementById('alert-container');
  
  // Cria o elemento de alerta corretamente
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.innerHTML = `
      ${message}
      <button type="button" class="btn-close"></button>
  `;
  
  alertContainer.appendChild(alertDiv);
  
  // Configura o botão de fechar CORRETAMENTE
  const closeBtn = alertDiv.querySelector('.btn-close');
  if (closeBtn) {  // Verifica se o botão existe
      closeBtn.addEventListener('click', () => {
          alertDiv.remove();
      });
  }
  
  // Remove automaticamente após 5 segundos
  setTimeout(() => {
      if (alertDiv.parentNode) {
          alertDiv.remove();
      }
  }, 5000);
}

// Função para lidar com a resposta do Google OAuth
function handleCredentialResponse(response) {
  // Envia o token JWT para o backend
  fetch('/auth/google', {
      method: 'POST',
      headers: {
          'Content-Type': 'application/json',
      },
      body: JSON.stringify({
          credential: response.credential
      })
  })
  .then(response => response.json())
  .then(data => {
      if (data.success) {
          showAlert('Login com Google realizado com sucesso!', 'success');
          // Redirecionar para a página inicial
          setTimeout(() => {
              window.location.href = '/';
          }, 1500);
      } else {
          showAlert(data.error || 'Erro ao fazer login com Google', 'danger');
      }
  })
  .catch(error => {
      console.error('Erro:', error);
      showAlert('Erro ao processar login com Google', 'danger');
  });
}

// Validação de confirmação de senha
function validarSenhas() {
  const senha = document.getElementById('senha').value;
  const confirmarSenha = document.getElementById('confirmarSenha').value;
  const confirmarInput = document.getElementById('confirmarSenha');
  
  if (senha !== confirmarSenha) {
      confirmarInput.classList.add('is-invalid');
      return false;
  } else {
      confirmarInput.classList.remove('is-invalid');
      return true;
  }
}

// Registrar
if (document.getElementById('registerForm')) {
  document.getElementById('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!validarSenhas()) {
          showAlert('As senhas não coincidem!', 'danger');
          return;
      }

      const formData = new FormData(e.target);
      const response = await fetch('/auth/registrar', {
          method: 'POST',
          body: new URLSearchParams(formData)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        showAlert(result.message || 'Cadastro realizado com sucesso!', 'success');
        window.location.assign('/login');
        window.location.replace('/login');
    } else {
          showAlert(result.error || 'Erro ao cadastrar', 'danger');
      }
  });
}

if (document.getElementById('loginForm')) {
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const response = await fetch('/auth/login', {
          method: 'POST',
          body: new URLSearchParams(formData)
      });
      
      const result = await response.json();
      
      if (response.ok) {
          showAlert(result.message || 'Login bem-sucedido!', 'success');
          // Redirecionar para a página inicial após login bem-sucedido
          setTimeout(() => {
              window.location.href = '/';
          }, 1500);
      } else {
          showAlert(result.error || 'Credenciais inválidas', 'danger');
      }
  });
}

// ===== FUNCIONALIDADES DO PORTAL DE NOTÍCIAS =====

// Dados simulados de notícias adicionais
const additionalNews = [
    {
        category: "Robótica",
        title: "WAP W3000: o robô aspirador inteligente com custo acessível",
        author: "Roberto Lima",
        content: "Novo robô aspirador promete revolucionar a limpeza doméstica com tecnologia avançada e preço competitivo no mercado brasileiro...",
        date: "17 de agosto, 2025"
    },
    {
        category: "Gaming",
        title: "10 franquias que deviam voltar no Nintendo Switch 2",
        author: "Fernanda Gomes",
        content: "Com o lançamento do sucessor do Switch se aproximando, listamos as franquias mais esperadas pelos fãs para retornarem...",
        date: "16 de agosto, 2025"
    },
    {
        category: "Smartphones",
        title: "5 recursos que só existem em celulares da Motorola",
        author: "André Martins",
        content: "A Motorola mantém algumas funcionalidades exclusivas que diferenciam seus smartphones da concorrência. Conheça os principais...",
        date: "16 de agosto, 2025"
    },
    {
        category: "Streaming",
        title: "5 séries de TV resgatadas pela Netflix",
        author: "Camila Torres",
        content: "A plataforma de streaming tem o hábito de reviver séries canceladas, dando uma segunda chance para produções queridas pelo público...",
        date: "15 de agosto, 2025"
    },
    {
        category: "Cibersegurança",
        title: "Brasil conhece IA, mas ainda não a compreende totalmente",
        author: "Daniel Rocha",
        content: "Pesquisa revela que brasileiros estão familiarizados com inteligência artificial, mas ainda têm dúvidas sobre seu funcionamento...",
        date: "15 de agosto, 2025"
    },
    {
        category: "Regulamentação",
        title: "EUA processam plataforma de jogos por negligenciar proteção infantil",
        author: "Patricia Souza",
        content: "Autoridades americanas movem ação judicial contra empresa de jogos online por falhas na proteção de menores de idade...",
        date: "14 de agosto, 2025"
    }
];

// Todas as notícias (incluindo as que já estão na página)
const allNews = [
    {
        category: "Inteligência Artificial",
        title: "OpenAI lança subscrição do ChatGPT por menos de 4 euros",
        author: "João Silva",
        content: "A OpenAI anunciou uma nova opção de assinatura mais acessível para o ChatGPT, tornando a inteligência artificial mais disponível para usuários individuais...",
        date: "19 de agosto, 2025"
    },
    {
        category: "Smartphones",
        title: "iPhone 17 chega no próximo mês: saiba todos os rumores",
        author: "Maria Santos",
        content: "Apple se prepara para lançar a nova geração do iPhone com recursos revolucionários. Confira todas as especulações e vazamentos sobre o dispositivo...",
        date: "19 de agosto, 2025"
    },
    {
        category: "Sistemas Operacionais",
        title: "Huawei prevê que HarmonyOS se equipare a Android e iOS",
        author: "Carlos Oliveira",
        content: "A gigante chinesa Huawei tem grandes expectativas para seu sistema operacional HarmonyOS, projetando que alcance a mesma relevância dos concorrentes...",
        date: "19 de agosto, 2025"
    },
    {
        category: "Tablets",
        title: "Galaxy Tab S10 Lite 5G: novo tablet da Samsung",
        author: "Ana Costa",
        content: "Samsung prepara o lançamento de um novo tablet com conectividade 5G, prometendo alta performance e mobilidade para usuários profissionais...",
        date: "18 de agosto, 2025"
    },
    {
        category: "Energia Solar",
        title: "Células solares: descoberta promete melhorias nos sistemas",
        author: "Pedro Almeida",
        content: "Pesquisadores descobriram um segundo efeito essencial além do fotovoltaico que pode revolucionar a eficiência dos painéis solares...",
        date: "18 de agosto, 2025"
    },
    {
        category: "Redes Sociais",
        title: "Instagram lidera, TikTok cresce nas redes sociais",
        author: "Lucia Ferreira",
        content: "Novo relatório mostra as tendências das redes sociais, com Instagram mantendo liderança enquanto TikTok apresenta crescimento acelerado...",
        date: "17 de agosto, 2025"
    },
    ...additionalNews
];

let currentNewsIndex = 6; // Começamos com 6 notícias já carregadas

// Função para pesquisar notícias
function searchNews(event) {
    event.preventDefault();
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (!searchTerm) {
        showAllNews();
        return;
    }
    
    const filteredNews = allNews.filter(news => 
        news.title.toLowerCase().includes(searchTerm) ||
        news.category.toLowerCase().includes(searchTerm) ||
        news.author.toLowerCase().includes(searchTerm) ||
        news.content.toLowerCase().includes(searchTerm)
    );
    
    displaySearchResults(filteredNews, searchTerm);
}

// Função para exibir resultados da pesquisa
function displaySearchResults(results, searchTerm) {
    const newsContainer = document.getElementById('news-container');
    const mainTitle = document.querySelector('.main-title');
    
    if (results.length === 0) {
        mainTitle.textContent = `Nenhum resultado encontrado para "${searchTerm}"`;
        newsContainer.innerHTML = `
            <div class="col-12 text-center">
                <div class="alert alert-info" role="alert">
                    <h4 class="alert-heading">Nenhuma notícia encontrada!</h4>
                    <p>Não encontramos notícias relacionadas ao termo "${searchTerm}". Tente pesquisar por outros termos.</p>
                    <hr>
                    <button class="btn btn-primary" onclick="showAllNews()">Ver todas as notícias</button>
                </div>
            </div>
        `;
        return;
    }
    
    mainTitle.textContent = `Resultados da pesquisa: "${searchTerm}" (${results.length} encontrada${results.length > 1 ? 's' : ''})`;
    
    newsContainer.innerHTML = results.map(news => createNewsCard(news)).join('');
    
    // Adicionar botão para voltar
    newsContainer.innerHTML += `
        <div class="col-12 text-center mt-4">
            <button class="btn btn-secondary" onclick="showAllNews()">Ver todas as notícias</button>
        </div>
    `;
}

// Função para mostrar todas as notícias
function showAllNews() {
    const mainTitle = document.querySelector('.main-title');
    const newsContainer = document.getElementById('news-container');
    const searchInput = document.getElementById('searchInput');
    
    mainTitle.textContent = 'Últimas Notícias de Tecnologia';
    searchInput.value = '';
    
    // Mostrar as primeiras 6 notícias
    currentNewsIndex = 6;
    newsContainer.innerHTML = allNews.slice(0, currentNewsIndex).map(news => createNewsCard(news)).join('');
    
    // Adicionar botão "Carregar Mais" se houver mais notícias
    if (currentNewsIndex < allNews.length) {
        const loadMoreSection = document.querySelector('.text-center.mt-4');
        if (loadMoreSection) {
            loadMoreSection.style.display = 'block';
        }
    }
}

// Função para criar um card de notícia
function createNewsCard(news) {
    return `
        <div class="col-lg-4 col-md-6 mb-4">
            <div class="card news-card">
                <div class="card-body">
                    <span class="news-category">${news.category}</span>
                    <h5 class="card-title">${news.title}</h5>
                    <h6 class="card-subtitle mb-2 text-muted">Por: ${news.author}</h6>
                    <p class="card-text">${news.content}</p>
                    <div class="news-date">${news.date}</div>
                    <a href="#" class="card-link" onclick="openNewsModal('${news.title.replace(/'/g, "\\'")}', '${news.author}', '${news.content.replace(/'/g, "\\'")}', '${news.date}', '${news.category}')">Ler mais</a>
                </div>
            </div>
        </div>
    `;
}

// Função para carregar mais notícias
function loadMoreNews() {
    const newsContainer = document.getElementById('news-container');
    const loadMoreBtn = document.querySelector('.text-center.mt-4');
    
    // Mostrar loading
    loadMoreBtn.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
        </div>
    `;
    
    // Simular carregamento
    setTimeout(() => {
        const nextBatch = allNews.slice(currentNewsIndex, currentNewsIndex + 3);
        
        if (nextBatch.length > 0) {
            newsContainer.innerHTML += nextBatch.map(news => createNewsCard(news)).join('');
            currentNewsIndex += nextBatch.length;
        }
        
        // Restaurar botão ou esconder se não há mais notícias
        if (currentNewsIndex >= allNews.length) {
            loadMoreBtn.style.display = 'none';
        } else {
            loadMoreBtn.innerHTML = `
                <button class="btn btn-primary btn-lg" onclick="loadMoreNews()">Carregar Mais Notícias</button>
            `;
        }
    }, 1000);
}

// Função para abrir modal com detalhes da notícia
function openNewsModal(title, author, content, date, category) {
    // Criar modal dinamicamente
    const modalHTML = `
        <div class="modal fade" id="newsModal" tabindex="-1" aria-labelledby="newsModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="newsModalLabel">${title}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-3">
                            <span class="badge bg-primary">${category}</span>
                            <small class="text-muted ms-2">Por: ${author} • ${date}</small>
                        </div>
                        <p>${content}</p>
                        <p class="text-muted">Esta é uma versão resumida da notícia. O conteúdo completo estaria disponível em uma implementação real do portal.</p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
                        <button type="button" class="btn btn-primary" onclick="shareNews('${title.replace(/'/g, "\\'")}', window.location.href)">Compartilhar</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remover modal existente se houver
    const existingModal = document.getElementById('newsModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Adicionar novo modal
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Mostrar modal
    const modal = new bootstrap.Modal(document.getElementById('newsModal'));
    modal.show();
    
    // Remover modal do DOM quando fechado
    document.getElementById('newsModal').addEventListener('hidden.bs.modal', function () {
        this.remove();
    });
}

// Função para compartilhar notícia
function shareNews(title, url) {
    if (navigator.share) {
        navigator.share({
            title: title,
            url: url || window.location.href
        });
    } else {
        // Fallback para navegadores que não suportam Web Share API
        const shareText = `Confira esta notícia: ${title} - ${url || window.location.href}`;
        navigator.clipboard.writeText(shareText).then(() => {
            showAlert('Link copiado para a área de transferência!', 'success');
        }).catch(() => {
            showAlert('Não foi possível copiar o link', 'warning');
        });
    }
}

// Inicialização quando a página carrega
document.addEventListener('DOMContentLoaded', function() {
    // Verificar se estamos na página principal (com o campo de pesquisa)
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        // Adicionar event listener para pesquisa em tempo real
        let searchTimeout;
        
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const searchTerm = this.value.toLowerCase().trim();
                if (searchTerm.length >= 2) {
                    const filteredNews = allNews.filter(news => 
                        news.title.toLowerCase().includes(searchTerm) ||
                        news.category.toLowerCase().includes(searchTerm) ||
                        news.author.toLowerCase().includes(searchTerm)
                    );
                    displaySearchResults(filteredNews, searchTerm);
                } else if (searchTerm.length === 0) {
                    showAllNews();
                }
            }, 300);
        });
        
        // Adicionar animação aos cards quando aparecem
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);
        
        // Observar todos os cards de notícias
        document.querySelectorAll('.news-card').forEach(card => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(30px)';
            card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            observer.observe(card);
        });
    }
});


// Função para fazer logout
async function logout() {
    try {
        const response = await fetch('/auth/logout', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert(result.message || 'Logout realizado com sucesso!', 'success');
            setTimeout(() => {
                window.location.href = '/';
            }, 1500);
        } else {
            showAlert(result.error || 'Erro ao fazer logout', 'danger');
        }
    } catch (error) {
        console.error('Erro:', error);
        showAlert('Erro ao processar logout', 'danger');
    }
}

// Função para upload de imagem de perfil
async function uploadProfileImage() {
    const fileInput = document.getElementById('imageUpload');
    const file = fileInput.files[0];
    
    if (!file) {
        showAlert('Nenhum arquivo selecionado', 'warning');
        return;
    }
    
    // Verificar se é uma imagem
    if (!file.type.startsWith('image/')) {
        showAlert('Por favor, selecione apenas arquivos de imagem', 'danger');
        return;
    }
    
    // Verificar tamanho do arquivo (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
        showAlert('A imagem deve ter no máximo 5MB', 'danger');
        return;
    }
    
    const formData = new FormData();
    formData.append('profileImage', file);
    
    try {
        const response = await fetch('/auth/upload-profile-image', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Atualizar a imagem na página
            document.getElementById('profileImage').src = result.imageUrl;
            showAlert('Foto de perfil atualizada com sucesso!', 'success');
        } else {
            showAlert(result.error || 'Erro ao fazer upload da imagem', 'danger');
        }
    } catch (error) {
        console.error('Erro:', error);
        showAlert('Erro ao processar upload da imagem', 'danger');
    }
}



// ===== FUNCIONALIDADE DE MOSTRAR/ESCONDER SENHA =====

// Função para alternar visibilidade da senha
function togglePasswordVisibility(passwordFieldId, toggleButtonId, iconId) {
    const passwordField = document.getElementById(passwordFieldId);
    const toggleIcon = document.getElementById(iconId);
    
    if (passwordField.type === 'password') {
        passwordField.type = 'text';
        toggleIcon.classList.remove('bi-eye');
        toggleIcon.classList.add('bi-eye-slash');
    } else {
        passwordField.type = 'password';
        toggleIcon.classList.remove('bi-eye-slash');
        toggleIcon.classList.add('bi-eye');
    }
}

// Inicializar funcionalidade de mostrar/esconder senha quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    // Para o campo de senha principal (login e registro)
    const togglePassword = document.getElementById('togglePassword');
    if (togglePassword) {
        togglePassword.addEventListener('click', function() {
            togglePasswordVisibility('senha', 'togglePassword', 'togglePasswordIcon');
        });
    }
    
    // Para o campo de confirmar senha (apenas no registro)
    const toggleConfirmPassword = document.getElementById('toggleConfirmPassword');
    if (toggleConfirmPassword) {
        toggleConfirmPassword.addEventListener('click', function() {
            togglePasswordVisibility('confirmarSenha', 'toggleConfirmPassword', 'toggleConfirmPasswordIcon');
        });
    }
});

