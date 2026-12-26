# Фронтенд
FROM node:22-alpine AS web
WORKDIR /web
COPY seed/*.json /seed/
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Бэкенд
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY global.json Directory.Build.props ./
COPY src/Boxwood.Api/Boxwood.Api.csproj src/Boxwood.Api/
RUN dotnet restore src/Boxwood.Api/Boxwood.Api.csproj
COPY src/ src/
RUN dotnet publish src/Boxwood.Api/Boxwood.Api.csproj -c Release --no-restore -o /app

# Запуск: сайт и API в одном контейнере
FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=build /app .
COPY --from=web /web/dist wwwroot
COPY seed /seed

# Каталог тома заранее принадлежит пользователю app, иначе Docker создаст их от root
RUN mkdir -p /home/app/.aspnet/DataProtection-Keys && chown -R $APP_UID /home/app/.aspnet
USER $APP_UID
ENTRYPOINT ["dotnet", "Boxwood.Api.dll"]
