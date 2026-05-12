# Utiliser une image Python stable basée sur Debian Bookworm
FROM python:3.12-slim-bookworm

# Metadata
LABEL maintainer="you@example.com" \
      description="AMALET backend (Python 3.12) - optimized Dockerfile"

# Empêcher debconf de poser des questions interactives
ENV DEBIAN_FRONTEND=noninteractive

WORKDIR /app

# Installer les dépendances système nécessaires
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    git \
    curl \
    ca-certificates \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copier requirements et installer (hors torch par défaut)
COPY requirements.txt /app/requirements.txt

RUN grep -v -E "torch|torch-geometric" /app/requirements.txt > /app/requirements_no_torch.txt \
    && pip install --no-cache-dir -r /app/requirements_no_torch.txt

# Optionnel : installer torch CPU-only
ARG INSTALL_TORCH=false
RUN if [ "$INSTALL_TORCH" = "true" ]; then \
      pip install --no-cache-dir torch==2.5.1 -f https://download.pytorch.org/whl/cpu/torch_stable.html ; \
    fi

# Optionnel : installer torch-geometric
ARG INSTALL_TORCH_GEOMETRIC=false
RUN if [ "$INSTALL_TORCH_GEOMETRIC" = "true" ]; then \
      pip install --no-cache-dir torch-geometric==2.6.1 ; \
    fi

# Copier le code backend
COPY . /app
COPY models ./backend/models

# Créer un utilisateur non-root pour plus de sécurité
RUN useradd --create-home appuser || true
USER appuser
ENV PATH="/home/appuser/.local/bin:${PATH}"

# Exposer le port de l’API
EXPOSE 8000

# Commande par défaut : lancer Uvicorn
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
