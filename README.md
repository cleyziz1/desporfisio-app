# Desporfisio — Aplicativo Móvel (Android & iOS via Capacitor)

Aplicativo móvel profissional criado com **Vite + Capacitor 7** para a **Clínica de Reabilitação Desporfisio** (`br.com.clinicadesporfisio.app`).

## Recursos incluídos
- **5 Abas Nativas Inferiores (Safe-Area Notch / Dynamic Island / Gesture Bar):**
  1. **Início:** Hero 3D com troca de especialidade (muda cor do fundo e da barra de status nativa), sequência WebP de 48 quadros controlada pela rolagem, cartões com a logo oficial que mudam a cor do fundo, triagem *"Onde dói hoje?"* e rodapé monumental com textura aqua-gel.
  2. **Exercícios:** Cartilha terapêutica por protocolo (*Coluna*, *Ombro*, *Joelho*, *Pilates*), cronômetro integrado, checklist diário salvo no aparelho e lembretes locais (`@capacitor/local-notifications`).
  3. **Agenda:** Pré-agendamento em 4 toques (especialidade, fisioterapeuta real da clínica, particular/convênio, data e horário), lista persistente de agendamentos, lembrete local e confirmação direta no WhatsApp.
  4. **Evolução:** Escala visual de dor (EVA 0–10), gráfico dinâmico de tendência em SVG, histórico salvo localmente e compartilhamento nativo (`@capacitor/share`).
  5. **Clínica:** Perfil editável do paciente, equipe real com fotos e CREFITO, espaços da clínica, avaliações 5★, guia da 1ª sessão, mapa/contato e controles obrigatórios de privacidade LGPD + exclusão de dados (exigidos pela App Store e Google Play).
- **7 Plugins Nativos Capacitor integrados:** `@capacitor/app`, `@capacitor/haptics`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/local-notifications`, `@capacitor/preferences`, `@capacitor/share`.
- **30 arquivos nativos de ícone e splash screen** já gerados com a logo da Desporfisio em `android/` e `ios/`.

## Comandos principais
```bash
# 1. Rodar preview local no navegador
npm run dev

# 2. Compilar build de produção e sincronizar com Android e iOS
npm run cap:sync

# 3. Abrir no Android Studio para gerar APK / AAB (Google Play)
npm run cap:android

# 4. Abrir no Xcode (em um Mac ou build na nuvem Codemagic/Appflow) para iOS (TestFlight / App Store)
npm run cap:ios
```
