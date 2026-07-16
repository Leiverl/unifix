# Build APK

## 1. Instalar EAS CLI

```bash
npm install -g eas-cli
```

## 2. Iniciar sesión

```bash
eas login
```

## 3. Configurar variables

Copia `.env.example` a `.env` y reemplaza:

- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_SOCKET_URL`
- `EXPO_PUBLIC_EAS_PROJECT_ID`

Actualmente este proyecto ya quedó preparado con:

```env
EXPO_PUBLIC_API_URL=https://unifix-production.up.railway.app/api
EXPO_PUBLIC_SOCKET_URL=https://unifix-production.up.railway.app
```

Solo te faltará completar `EXPO_PUBLIC_EAS_PROJECT_ID` cuando asocies el proyecto con tu cuenta Expo/EAS.

## 4. Configurar EAS en el proyecto

```bash
cd mobile
eas build:configure
```

Si no tienes `eas` instalado globalmente, puedes usar:

```bash
npx eas-cli build:configure
```

Si `eas whoami` responde `Not logged in`, primero debes hacer:

```bash
npx eas-cli login
```

## 5. Generar APK instalable

```bash
npm run build:android:apk
```

## 6. Generar AAB de producción

```bash
npm run build:android:aab
```

## 7. Verificación previa

```bash
npm run typecheck
```

## Notas

- El APK (`preview`) es para instalar y probar directamente.
- El AAB (`production`) es el formato recomendado para Google Play.
- Las push notifications deben probarse en dispositivo físico.
