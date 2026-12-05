FROM node:24-bookworm-slim AS node

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
COPY --from=node /usr/local/ /usr/local/
WORKDIR /src

COPY global.json package.json package-lock.json ./
RUN npm ci

COPY DoubleOrNothing/ ./DoubleOrNothing/
RUN dotnet publish DoubleOrNothing/Web/Web.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
COPY --from=build /app/publish/ ./
USER app
ENTRYPOINT ["dotnet", "DoubleOrNothing.Web.dll"]
