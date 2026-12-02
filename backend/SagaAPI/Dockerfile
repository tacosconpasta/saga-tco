# El contexto de construcción es backend/, no esta carpeta: la imagen necesita también
# backend/sql, que el proyecto copia junto al ensamblado.

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
USER $APP_UID
WORKDIR /app
EXPOSE 8080

# Compila el proyecto
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["SagaAPI/SagaAPI.csproj", "SagaAPI/"]
RUN dotnet restore "./SagaAPI/SagaAPI.csproj"
COPY . .
WORKDIR "/src/SagaAPI"
RUN dotnet build "./SagaAPI.csproj" -c $BUILD_CONFIGURATION -o /app/build

# Publica el proyecto para copiarlo a la etapa final
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./SagaAPI.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "SagaAPI.dll"]
