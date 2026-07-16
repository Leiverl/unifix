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

## 4. Configurar EAS en el proyecto

```bash
cd mobile
eas build:configure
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
