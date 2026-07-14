// Acessibilidade e Lógica de Anamnese - Rosina Del Barrio

document.addEventListener('DOMContentLoaded', () => {
    // --- ESTADO GLOBAL DA APLICATIVO ---
    let currentStep = 1;
    const totalSteps = 6;
    let voiceActive = true;
    let baseFontSize = 100; // 100% = 16px

    // Elementos da Interface
    const form = document.getElementById('anamnese-form');
    const steps = document.querySelectorAll('.form-step');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const progressText = document.getElementById('progress-text');
    const printPdfBtn = document.getElementById('print-pdf-btn');

    // Controles de Acessibilidade
    const toggleVoiceBtn = document.getElementById('toggle-voice');
    const toggleContrastBtn = document.getElementById('toggle-contrast');
    const increaseFontBtn = document.getElementById('increase-font');
    const decreaseFontBtn = document.getElementById('decrease-font');

    // --- SINTETIZADOR DE ÁUDIO (Web Audio API) ---
    // Cria tons puros para feedback positivo/negativo sem depender de arquivos externos
    let audioCtx = null;

    function initAudioContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playTone(frequency, duration, type = 'sine', volume = 0.1) {
        try {
            initAudioContext();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);

            gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
            // Suaviza o final do som para não dar "click"
            gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.start();
            oscillator.stop(audioCtx.currentTime + duration);
        } catch (e) {
            console.warn("Web Audio API não suportada ou bloqueada pelo navegador:", e);
        }
    }

    // Sons específicos de acessibilidade
    const playPositiveSound = () => playTone(660, 0.15, 'sine', 0.15); // Som agudo, limpo
    const playNegativeSound = () => playTone(330, 0.2, 'sine', 0.15); // Som mais grave
    const playSuccessSound = () => {
        playTone(523.25, 0.1, 'sine', 0.1); // C5
        setTimeout(() => playTone(659.25, 0.2, 'sine', 0.1), 80); // E5
    };
    const playErrorSound = () => playTone(180, 0.3, 'sawtooth', 0.15); // Som "buzzer" de erro

    // --- LEITURA POR VOZ (Web Speech API) ---
    function speakText(text) {
        if (!voiceActive) return;
        
        // Cancela leituras anteriores
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-BR';
        utterance.rate = 1.0; // Velocidade de leitura confortável
        
        // Tenta encontrar uma voz em Português
        const voices = window.speechSynthesis.getVoices();
        const ptVoice = voices.find(voice => voice.lang.includes('pt-BR') || voice.lang.includes('pt_BR'));
        if (ptVoice) {
            utterance.voice = ptVoice;
        }

        window.speechSynthesis.speak(utterance);
    }

    // Garante que as vozes sejam carregadas no Chrome/Safari
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {};
    }

    // Função auxiliar para falar elementos ao passar o mouse ou focar
    function attachVoiceListeners(element, customText = '') {
        const textToSpeak = customText || element.getAttribute('data-tts');
        if (!textToSpeak) return;

        const triggerSpeech = () => {
            initAudioContext(); // Ativa contexto de áudio em gestos do usuário
            speakText(textToSpeak);
        };

        element.addEventListener('mouseenter', triggerSpeech);
        element.addEventListener('focus', triggerSpeech);
    }

    // Inicializa leitura de voz em todos elementos marcados
    function initAccessibilityVoiceEvents() {
        document.querySelectorAll('[data-tts]').forEach(el => {
            attachVoiceListeners(el);
        });

        // Configuração dos botões Sim/Não com seus respectivos sons e vozes
        document.querySelectorAll('.binary-btn').forEach(btn => {
            const isYes = btn.classList.contains('btn-yes');
            const questionText = btn.closest('.question-card').querySelector('.question-label').innerText;
            const optionDesc = isYes ? btn.getAttribute('data-tts-pos') : btn.getAttribute('data-tts-neg');
            
            // Texto falado inclui a pergunta para contextualizar deficientes visuais
            const fullSpeechText = `${questionText}. Opção: ${optionDesc}`;

            btn.addEventListener('mouseenter', () => {
                if (isYes) playPositiveSound();
                else playNegativeSound();
                speakText(fullSpeechText);
            });

            btn.addEventListener('focus', () => {
                if (isYes) playPositiveSound();
                else playNegativeSound();
                speakText(fullSpeechText);
            });
        });
    }

    // Executa a carga inicial da voz
    initAccessibilityVoiceEvents();

    // --- CONTROLES DE ACESSIBILIDADE SUPERIOR ---

    // Toggle de Voz
    toggleVoiceBtn.addEventListener('click', () => {
        voiceActive = !voiceActive;
        toggleVoiceBtn.classList.toggle('active', voiceActive);
        toggleVoiceBtn.setAttribute('aria-pressed', voiceActive);
        
        if (voiceActive) {
            playSuccessSound();
            speakText("Guia por voz ativado.");
        } else {
            window.speechSynthesis.cancel();
        }
    });

    // Toggle de Contraste
    toggleContrastBtn.addEventListener('click', () => {
        const isContrast = document.body.classList.toggle('high-contrast');
        toggleContrastBtn.classList.toggle('active', isContrast);
        toggleContrastBtn.setAttribute('aria-pressed', isContrast);
        playSuccessSound();
        speakText(isContrast ? "Alto contraste ativado." : "Contraste padrão restaurado.");
    });

    // Ajuste de Tamanho da Fonte
    increaseFontBtn.addEventListener('click', () => {
        if (baseFontSize < 140) {
            baseFontSize += 10;
            document.documentElement.style.setProperty('--base-font-size', `${baseFontSize}%`);
            playSuccessSound();
            speakText("Tamanho do texto aumentado.");
        } else {
            playErrorSound();
        }
    });

    decreaseFontBtn.addEventListener('click', () => {
        if (baseFontSize > 90) {
            baseFontSize -= 10;
            document.documentElement.style.setProperty('--base-font-size', `${baseFontSize}%`);
            playSuccessSound();
            speakText("Tamanho do texto diminuído.");
        } else {
            playErrorSound();
        }
    });


    // --- MAPA DA DOR INTERATIVO (ETAPA 3) ---
    const bodyParts = document.querySelectorAll('.body-part');
    const painCheckboxes = document.querySelectorAll('.pain-item-label input');

    // Sincroniza SVG -> Checkbox
    bodyParts.forEach(part => {
        const partName = part.getAttribute('data-part');
        
        // Define texto de leitura dinâmica para acessibilidade do boneco
        const readableName = part.getAttribute('aria-label');
        part.setAttribute('data-tts', `Região: ${readableName}. Clique para selecionar ou desmarcar.`);
        attachVoiceListeners(part);

        // Evento de Clique
        part.addEventListener('click', () => togglePartSelection(partName));

        // Evento de Teclado (Enter ou Espaço)
        part.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                togglePartSelection(partName);
            }
        });
    });

    // Sincroniza Checkbox -> SVG
    painCheckboxes.forEach(cb => {
        const label = cb.closest('.pain-item-label');
        const partRef = label.getAttribute('data-part-ref');

        cb.addEventListener('change', () => {
            updateVisualPartState(partRef, cb.checked);
            playSuccessSound();
            speakText(`${cb.value} ${cb.checked ? 'marcado' : 'desmarcado'}`);
        });

        // Eventos de leitura para a lista de checkboxes
        attachVoiceListeners(label);
    });

    function togglePartSelection(partName) {
        // Encontra o checkbox correspondente
        const checkbox = Array.from(painCheckboxes).find(cb => {
            return cb.closest('.pain-item-label').getAttribute('data-part-ref') === partName;
        });

        if (checkbox) {
            checkbox.checked = !checkbox.checked;
            updateVisualPartState(partName, checkbox.checked);
            playSuccessSound();
            speakText(`${checkbox.value} ${checkbox.checked ? 'marcado como ponto de dor' : 'desmarcado'}`);
        }
    }

    function updateVisualPartState(partName, isSelected) {
        // Atualiza a classe no SVG
        document.querySelectorAll(`.body-part[data-part="${partName}"]`).forEach(part => {
            part.classList.toggle('selected', isSelected);
            part.setAttribute('aria-checked', isSelected);
        });

        // Atualiza a classe visual da Label correspondente
        const checkbox = Array.from(painCheckboxes).find(cb => {
            return cb.closest('.pain-item-label').getAttribute('data-part-ref') === partName;
        });
        if (checkbox) {
            const label = checkbox.closest('.pain-item-label');
            label.classList.toggle('selected-label', isSelected);
        }
    }


    // --- BOTÕES DE SELEÇÃO BINÁRIA (SIM/NÃO) (ETAPAS 4 E 5) ---
    document.querySelectorAll('.question-card').forEach(card => {
        const buttons = card.querySelectorAll('.binary-btn');
        const hiddenInput = card.querySelector('input[type="hidden"]');

        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                const value = btn.getAttribute('data-value');
                hiddenInput.value = value;

                // Remove classe selecionado de todos do mesmo card
                buttons.forEach(b => b.classList.remove('selected'));
                // Adiciona na atual
                btn.classList.add('selected');

                playSuccessSound();
                speakText(`Selecionado: ${value}`);

                // Remove aviso visual de erro se houver
                card.classList.remove('error-card');
            });
        });
    });


    // --- NAVEGAÇÃO ENTRE ETAPAS ---

    function showStep(stepIndex) {
        steps.forEach(step => step.classList.remove('active'));
        const activeStepEl = document.getElementById(`step-${stepIndex}`);
        activeStepEl.classList.add('active');

        // Atualiza botões
        prevBtn.classList.toggle('disabled', stepIndex === 1);
        prevBtn.setAttribute('aria-disabled', stepIndex === 1);

        if (stepIndex === totalSteps) {
            nextBtn.querySelector('span').innerText = 'Finalizar';
        } else {
            nextBtn.querySelector('span').innerText = 'Avançar';
        }

        // Atualiza progresso
        const progressPercentage = (stepIndex / totalSteps) * 100;
        progressBarFill.style.width = `${progressPercentage}%`;
        
        const stepName = activeStepEl.getAttribute('data-step-name');
        const progressMessage = `Passo ${stepIndex} de ${totalSteps}: ${stepName}`;
        progressText.innerText = `Passo ${stepIndex} de ${totalSteps}`;
        progressText.setAttribute('data-tts', progressMessage);
        
        // Foca no cabeçalho do passo ativo para leitura imediata por leitores de tela
        const headerTitle = activeStepEl.querySelector('.step-title');
        if (headerTitle) {
            headerTitle.setAttribute('tabindex', '-1');
            headerTitle.focus();
        }

        // Narra o novo passo automaticamente se voz ativa
        speakText(progressMessage + ". " + (headerTitle ? headerTitle.getAttribute('data-tts') : ''));

        // Se for o passo final (Resumo), compila os dados
        if (stepIndex === 6) {
            buildSummary();
        }
    }

    // Validação de campos por etapa
    function validateStep(stepIndex) {
        const stepEl = document.getElementById(`step-${stepIndex}`);
        let isValid = true;

        if (stepIndex === 1) {
            // Aceite do consentimento
            const consentCheck = document.getElementById('consent-check');
            if (!consentCheck.checked) {
                consentCheck.closest('.consent-checkbox-wrapper').classList.add('error-pulse');
                isValid = false;
            } else {
                consentCheck.closest('.consent-checkbox-wrapper').classList.remove('error-pulse');
            }
        } 
        else if (stepIndex === 2) {
            // Campos de identificação obrigatórios
            const nameInput = document.getElementById('input-name');
            const phoneInput = document.getElementById('input-phone');
            const emergencyInput = document.getElementById('input-emergency');

            [nameInput, phoneInput, emergencyInput].forEach(input => {
                if (!input.value.trim()) {
                    input.classList.add('error-input');
                    isValid = false;
                } else {
                    input.classList.remove('error-input');
                }
            });
        } 
        else if (stepIndex === 4 || stepIndex === 5) {
            // Perguntas Sim/Não devem ter resposta selecionada
            const hiddenInputs = stepEl.querySelectorAll('input[type="hidden"]');
            hiddenInputs.forEach(input => {
                const card = input.closest('.question-card');
                if (!input.value) {
                    card.classList.add('error-card');
                    isValid = false;
                } else {
                    card.classList.remove('error-card');
                }
            });
        }

        if (!isValid) {
            playErrorSound();
            speakText("Por favor, preencha as informações obrigatórias deste passo antes de avançar.");
        }

        return isValid;
    }

    // Avançar
    nextBtn.addEventListener('click', () => {
        initAudioContext();
        if (currentStep < totalSteps) {
            if (validateStep(currentStep)) {
                currentStep++;
                showStep(currentStep);
            }
        } else {
            // Final do formulário no botão final
            if (validateStep(currentStep)) {
                playSuccessSound();
                speakText("Tudo preenchido com sucesso! Você pode agora salvar seu PDF.");
            }
        }
    });

    // Voltar
    prevBtn.addEventListener('click', () => {
        initAudioContext();
        if (currentStep > 1) {
            currentStep--;
            showStep(currentStep);
        }
    });


    // --- COMPILAÇÃO DO RESUMO FINAL (ETAPA 6) ---
    function buildSummary() {
        const nameVal = document.getElementById('input-name').value || 'Não informado';
        const phoneVal = document.getElementById('input-phone').value || 'Não informado';
        const emergencyVal = document.getElementById('input-emergency').value || 'Não informado';
        const complaintVal = document.getElementById('input-complaint').value || 'Nenhuma queixa adicional descrita.';

        // Pega dores marcadas
        const painSpots = [];
        painCheckboxes.forEach(cb => {
            if (cb.checked) painSpots.push(cb.value);
        });
        const painVal = painSpots.length > 0 ? painSpots.join(', ') : 'Nenhuma área de dor relatada';

        // Pega perguntas sim/não
        const tromboseVal = document.querySelector('input[name="trombose"]').value || 'Não respondido';
        const cardiacoVal = document.querySelector('input[name="cardiaco"]').value || 'Não respondido';
        const febreVal = document.querySelector('input[name="febre"]').value || 'Não respondido';
        const gestanteVal = document.querySelector('input[name="gestante"]').value || 'Não respondido';
        const cirurgiasVal = document.querySelector('input[name="cirurgias"]').value || 'Não respondido';
        const alergiasVal = document.querySelector('input[name="alergias"]').value || 'Não respondido';

        // Preenche na tela
        document.getElementById('sum-name').innerText = nameVal;
        document.getElementById('sum-phone').innerText = phoneVal;
        document.getElementById('sum-emergency').innerText = emergencyVal;
        document.getElementById('sum-pain').innerText = painVal;

        document.getElementById('sum-trombose').innerText = tromboseVal;
        document.getElementById('sum-cardiaco').innerText = cardiacoVal;
        document.getElementById('sum-febre').innerText = febreVal;
        document.getElementById('sum-gestante').innerText = gestanteVal;
        document.getElementById('sum-cirurgias').innerText = cirurgiasVal;
        document.getElementById('sum-alergias').innerText = alergiasVal;

        // Preenche no template do PDF também
        document.getElementById('pdf-name').innerText = nameVal;
        document.getElementById('pdf-phone').innerText = phoneVal;
        document.getElementById('pdf-emergency').innerText = emergencyVal;
        document.getElementById('pdf-pain').innerText = painVal;
        document.getElementById('pdf-complaint').innerText = complaintVal;
        document.getElementById('pdf-date').innerText = new Date().toLocaleDateString('pt-BR');

        document.getElementById('pdf-trombose').innerText = tromboseVal;
        document.getElementById('pdf-cardiaco').innerText = cardiacoVal;
        document.getElementById('pdf-febre').innerText = febreVal;
        document.getElementById('pdf-gestante').innerText = gestanteVal;
        document.getElementById('pdf-cirurgias').innerText = cirurgiasVal;
        document.getElementById('pdf-alergias').innerText = alergiasVal;

        // Atualiza a leitura de voz para o resumo
        const summaryText = `Resumo preenchido. Nome: ${nameVal}. Telefone: ${phoneVal}. Contato de emergência: ${emergencyVal}. Áreas de dor: ${painVal}. Contraindicações: Trombose ou varizes: ${tromboseVal}. Cardiopatias: ${cardiacoVal}. Febre: ${febreVal}. Gestante: ${gestanteVal}. Cirurgias recentes: ${cirurgiasVal}. Alergias: ${alergiasVal}.`;
        document.getElementById('anamnese-summary').setAttribute('data-tts', summaryText);
    }


    // --- GERAÇÃO DE IMPRESSÃO / SALVAR EM PDF ---
    printPdfBtn.addEventListener('click', () => {
        playSuccessSound();
        speakText("Gerando seu arquivo PDF para download.");
        
        const nameVal = document.getElementById('input-name').value || 'Paciente';
        const element = document.getElementById('pdf-template');
        
        // Exibe temporariamente o template para renderização
        element.style.display = 'block';

        // Pequeno atraso de 150ms para dar tempo do navegador renderizar/redesenhar o elemento oculto
        setTimeout(() => {
            const opt = {
                margin:       15,
                filename:     `Anamnese_Massoterapia_${nameVal.replace(/\s+/g, '_')}.pdf`,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true, letterRendering: true, scrollY: 0, scrollX: 0 },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
                pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
            };

            // Executa o download real do PDF
            html2pdf().from(element).set(opt).save().then(() => {
                // Oculta novamente após a conclusão
                element.style.display = 'none';
                speakText("Download concluído com sucesso.");
            }).catch(err => {
                console.error("Erro na geração do PDF:", err);
                element.style.display = 'none';
                speakText("Ocorreu um erro ao gerar o PDF.");
            });
        }, 150);
    });

    // --- ENVIO DA FICHA VIA WHATSAPP ---
    const whatsappBtn = document.getElementById('whatsapp-btn');
    whatsappBtn.addEventListener('click', () => {
        playSuccessSound();
        speakText("Redirecionando para o WhatsApp.");
        
        const nameVal = document.getElementById('input-name').value || 'Não informado';
        const phoneVal = document.getElementById('input-phone').value || 'Não informado';
        const emergencyVal = document.getElementById('input-emergency').value || 'Não informado';
        const complaintVal = document.getElementById('input-complaint').value || 'Nenhuma queixa adicional descrita.';

        const painSpots = [];
        painCheckboxes.forEach(cb => {
            if (cb.checked) painSpots.push(cb.value);
        });
        const painVal = painSpots.length > 0 ? painSpots.join(', ') : 'Nenhuma';

        const tromboseVal = document.querySelector('input[name="trombose"]').value || 'Não respondido';
        const cardiacoVal = document.querySelector('input[name="cardiaco"]').value || 'Não respondido';
        const febreVal = document.querySelector('input[name="febre"]').value || 'Não respondido';
        const gestanteVal = document.querySelector('input[name="gestante"]').value || 'Não respondido';
        const cirurgiasVal = document.querySelector('input[name="cirurgias"]').value || 'Não respondido';
        const alergiasVal = document.querySelector('input[name="alergias"]').value || 'Não respondido';
        
        const text = `*FICHA DE ANAMNESE - MASSOTERAPIA*
*Dra. Rosina Del Barrio*
----------------------------------
*1. IDENTIFICAÇÃO*
• Nome: ${nameVal}
• Contato: ${phoneVal}
• Emergência: ${emergencyVal}
• Data: ${new Date().toLocaleDateString('pt-BR')}

*2. QUEIXA PRINCIPAL*
• Áreas de Dor: ${painVal}
• Detalhes: ${complaintVal}

*3. HISTÓRICO DE SAÚDE*
• Trombose/Varizes? ${tromboseVal}
• Cardiopatia/Marca-passo? ${cardiacoVal}
• Febre/Infecção hoje? ${febreVal}
• Gestante? ${gestanteVal}
• Cirurgias/Fraturas? ${cirurgiasVal}
• Alergia a cremes/óleos? ${alergiasVal}

*4. CONSENTIMENTO (LGPD)*
• Paciente declarou consentimento para tratamento de dados sensíveis de saúde em conformidade com a LGPD.`;

        const encodedText = encodeURIComponent(text);
        const url = `https://api.whatsapp.com/send?phone=5512991832163&text=${encodedText}`;
        window.open(url, '_blank');
    });

    // Remove classes de erro ao digitar nos campos
    document.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', () => {
            input.classList.remove('error-input');
        });
    });
});
