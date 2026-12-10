import axios from 'axios';

export function getCep(cep: string) {
  const url = `https://viacep.com.br/ws/${cep}/json/`;

  return axios.get(url)
    .then(response => {
      // O ViaCEP responde 200 com { erro: true } quando o CEP não existe.
      if (response.data?.erro) throw new Error('CEP não encontrado')
      return response.data
    })
    .catch(error => {
      throw new Error(error.message === 'CEP não encontrado' ? error.message : 'Não foi possível consultar o CEP');
    });
}