from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .cpf import cpf_valido, so_digitos


def _vazio_para_none(v):
    if isinstance(v, str):
        v = v.strip()
        return v or None
    return v


class PessoaBase(BaseModel):
    nome: str = Field(min_length=2, max_length=200)
    titulo_eleitor: str | None = None
    zona_eleitoral: str | None = None
    secao_eleitoral: str | None = None
    data_nascimento: date | None = None
    telefone: str | None = None
    email: str | None = None
    cep: str | None = None
    logradouro: str | None = None
    numero: str | None = None
    complemento: str | None = None
    bairro: str | None = None
    cidade: str | None = None
    uf: str | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    observacoes: str | None = None
    indicado_por_id: int | None = None

    @field_validator("*", mode="before")
    @classmethod
    def limpar(cls, v):
        return _vazio_para_none(v)

    @field_validator("titulo_eleitor", "cep")
    @classmethod
    def digitos(cls, v):
        return so_digitos(v) or None if v else None

    @field_validator("titulo_eleitor")
    @classmethod
    def titulo_tamanho(cls, v):
        if v and len(v) != 12:
            raise ValueError("Título de eleitor deve ter 12 dígitos")
        return v

    @field_validator("uf")
    @classmethod
    def uf_maiuscula(cls, v):
        return v.upper()[:2] if v else None


class PessoaCriar(PessoaBase):
    cpf: str

    @field_validator("cpf")
    @classmethod
    def validar_cpf(cls, v):
        v = so_digitos(v)
        if not cpf_valido(v):
            raise ValueError("CPF inválido")
        return v


class PessoaAtualizar(PessoaCriar):
    pass


class PessoaResumo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    cpf: str
    nome: str
    titulo_eleitor: str | None
    bairro: str | None
    cidade: str | None
    telefone: str | None
    tem_foto: bool = False
    total_ajudas: int = 0
    valor_total: Decimal = Decimal("0")
    ultima_ajuda: date | None = None


class AjudaCriar(BaseModel):
    data: date
    tipo: str | None = None
    descricao: str = Field(min_length=1)
    valor: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)


class AjudaOut(AjudaCriar):
    model_config = ConfigDict(from_attributes=True)
    id: int
    pessoa_id: int
    criado_em: datetime | None = None
    registrado_por_id: int | None = None
    registrado_por_nome: str | None = None


class PessoaOut(PessoaBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    cpf: str
    tem_foto: bool = False
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None
    ajudas: list[AjudaOut] = []
    total_ajudas: int = 0
    valor_total: Decimal = Decimal("0")
    indicado_por_nome: str | None = None
    total_indicados: int = 0
    criado_por_nome: str | None = None
    atualizado_por_nome: str | None = None

    @field_validator("*", mode="before")
    @classmethod
    def limpar(cls, v):  # não altera dados vindos do banco
        return v


class Pagina(BaseModel):
    itens: list[PessoaResumo]
    total: int
    pagina: int
    tamanho: int
    paginas: int


class PontoMapa(BaseModel):
    id: int
    nome: str
    bairro: str | None
    cidade: str | None
    latitude: float
    longitude: float
    total_ajudas: int
    valor_total: Decimal
    ultima_ajuda: date | None
    tem_foto: bool
    telefone: str | None = None
    zona_eleitoral: str | None = None
    secao_eleitoral: str | None = None
    indicado_por_id: int | None = None


class SemLocal(BaseModel):
    id: int
    nome: str
    bairro: str | None
    cidade: str | None
    tem_endereco: bool


class Mapa(BaseModel):
    pontos: list[PontoMapa]
    sem_local: list[SemLocal]


class Resumo(BaseModel):
    pessoas: int
    ajudas: int
    valor_total: Decimal
    com_localizacao: int


class Aniversariante(BaseModel):
    id: int
    nome: str
    data_nascimento: date
    aniversario: date
    dias_para: int
    idade: int
    telefone: str | None
    bairro: str | None
    cidade: str | None
    tem_foto: bool
    total_ajudas: int
    valor_total: Decimal
